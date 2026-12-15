import express from 'express';
import Notification from '../models/Notification.js';
import PushSubscription from '../models/PushSubscription.js';
import { requireAuth } from '../middleware/auth.js';
import { isGmailConfigured } from '../services/mailService.js';
import { isPushConfigured } from '../services/pushService.js';
import { dispatchNotification } from '../services/notifyDispatcher.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(40);
    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    res.json({
      notifications,
      unreadCount,
      channels: {
        gmailConfigured: isGmailConfigured(),
        pushConfigured: isPushConfigured(),
        vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '',
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/read-all', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/read', requireAuth, async (req, res) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    res.json({ notification: notif });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/subscribe', requireAuth, async (req, res) => {
  try {
    const sub = req.body;
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
      return res.status(400).json({ error: 'Invalid push subscription object' });
    }

    await PushSubscription.findOneAndUpdate(
      { endpoint: sub.endpoint },
      { userId: req.user._id, endpoint: sub.endpoint, keys: sub.keys },
      { upsert: true, new: true }
    );

    res.status(201).json({ subscribed: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/test', requireAuth, async (req, res) => {
  try {
    const notification = await dispatchNotification({
      userId: req.user._id,
      type: 'reminder',
      title: 'Pendlo Test Notification',
      message: 'Your In-App, Web Push, and Gmail notification pipeline is active.',
      badgeText: 'System Test',
    });
    res.json({ notification });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
