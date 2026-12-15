import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import { requireAuth } from '../middleware/auth.js';
import { sendGmailNotification } from '../services/mailService.js';

const router = express.Router();

const AVATAR_COLORS = ['#0F766E', '#B45309', '#1D4ED8', '#BE123C', '#4338CA', '#047857'];

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'pendlo_dev_secret', {
    expiresIn: '30d',
  });
}

function generateInviteCode() {
  return `PND-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      avatarColor,
    });

    // Create default personal workspace
    await Workspace.create({
      name: `${user.name.split(' ')[0]}'s Space`,
      description: 'Personal tasks & daily countdowns',
      isPersonal: true,
      ownerId: user._id,
      members: [{ userId: user._id, role: 'owner' }],
      inviteCode: generateInviteCode(),
    });

    const token = signToken(user._id);
    const safeUser = user.toObject();
    delete safeUser.passwordHash;

    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user._id);
    const safeUser = user.toObject();
    delete safeUser.passwordHash;

    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Login failed' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.patch('/preferences', requireAuth, async (req, res) => {
  try {
    const { emailEnabled, pushEnabled, dailyDigestHour, name } = req.body;
    if (name?.trim()) req.user.name = name.trim();
    if (typeof emailEnabled === 'boolean') req.user.notificationPrefs.emailEnabled = emailEnabled;
    if (typeof pushEnabled === 'boolean') req.user.notificationPrefs.pushEnabled = pushEnabled;
    if (typeof dailyDigestHour === 'number') req.user.notificationPrefs.dailyDigestHour = dailyDigestHour;

    await req.user.save();
    res.json({ user: req.user });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update preferences' });
  }
});

function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

router.post('/forgot-password', async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Email address is required' });
    }

    const user = await User.findOne({ email });
    if (user) {
      const code = String(crypto.randomInt(100000, 999999));
      user.resetPasswordTokenHash = hashResetCode(code);
      user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      const mailRes = await sendGmailNotification({
        to: user.email,
        subject: '[Pendlo] Your password reset code',
        title: 'Reset your Pendlo password',
        message: `Use this 6-digit code to reset your password (expires in 15 minutes): <br><br><strong style="font-size:22px;letter-spacing:4px;">${code}</strong>`,
        badgeText: 'Password Reset',
      });

      if (!mailRes.sent) {
        return res.status(503).json({
          error: 'Email service is not configured on the server yet.',
        });
      }
    }

    res.json({
      ok: true,
      message: 'If an account exists for that email, a 6-digit reset code has been sent.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to send reset code' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const code = req.body.code?.trim();
    const newPassword = req.body.newPassword;

    if (!email || !code || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'Email, 6-digit code, and new password (6+ chars) are required',
      });
    }

    const user = await User.findOne({
      email,
      resetPasswordTokenHash: hashResetCode(code),
      resetPasswordExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset code' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    const token = signToken(user._id);
    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    delete safeUser.resetPasswordTokenHash;
    delete safeUser.resetPasswordExpiresAt;

    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Password reset failed' });
  }
});

export default router;
