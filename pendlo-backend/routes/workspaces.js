import express from 'express';
import crypto from 'node:crypto';
import Workspace from '../models/Workspace.js';
import { requireAuth } from '../middleware/auth.js';
import { sendGmailNotification } from '../services/mailService.js';
import { dispatchNotification } from '../services/notifyDispatcher.js';

const router = express.Router();

function generateInviteCode() {
  return `PND-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function populateWorkspace(wsQuery) {
  return wsQuery.populate('members.userId', 'name email avatarColor');
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const workspaces = await populateWorkspace(
      Workspace.find({ 'members.userId': req.user._id }).sort({ isPersonal: -1, createdAt: 1 })
    );
    res.json({ workspaces });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Workspace name is required' });
    }

    const ws = await Workspace.create({
      name: name.trim(),
      description: description?.trim() || '',
      isPersonal: false,
      ownerId: req.user._id,
      members: [{ userId: req.user._id, role: 'owner' }],
      inviteCode: generateInviteCode(),
    });

    const populated = await populateWorkspace(Workspace.findById(ws._id));
    res.status(201).json({ workspace: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/join', requireAuth, async (req, res) => {
  try {
    const code = req.body.inviteCode?.trim().toUpperCase();
    if (!code) {
      return res.status(400).json({ error: 'Invite code is required' });
    }

    const ws = await Workspace.findOne({ inviteCode: code });
    if (!ws) {
      return res.status(404).json({ error: 'No workspace found with that invite code' });
    }

    const alreadyMember = ws.members.some(
      (m) => m.userId.toString() === req.user._id.toString()
    );
    if (!alreadyMember) {
      ws.members.push({ userId: req.user._id, role: 'member' });
      await ws.save();

      await dispatchNotification({
        userId: ws.ownerId,
        workspaceId: ws._id,
        type: 'team',
        title: `${req.user.name} joined ${ws.name}`,
        message: `${req.user.name} (${req.user.email}) joined your team workspace using the invite code.`,
        badgeText: 'Team Update',
      });
    }

    const populated = await populateWorkspace(Workspace.findById(ws._id));
    res.json({ workspace: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/invite-email', requireAuth, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) {
      return res.status(400).json({ error: 'Teammate email is required' });
    }

    const ws = await Workspace.findById(req.params.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });

    const isMember = ws.members.some((m) => m.userId.toString() === req.user._id.toString());
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    const result = await sendGmailNotification({
      to: email.trim(),
      subject: `${req.user.name} invited you to "${ws.name}" on Pendlo`,
      title: `Join "${ws.name}" on Pendlo`,
      message: `${req.user.name} invited you to collaborate together on tasks and deadlines. Open Pendlo and enter invite code: <strong>${ws.inviteCode}</strong>`,
      badgeText: 'Team Invite',
    });

    res.json({
      sent: result.sent,
      reason: result.reason || null,
      inviteCode: ws.inviteCode,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
