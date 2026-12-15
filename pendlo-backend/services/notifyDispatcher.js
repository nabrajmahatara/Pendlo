import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendGmailNotification } from './mailService.js';
import { sendPushToUser } from './pushService.js';

let ioInstance = null;

export function setSocketIo(io) {
  ioInstance = io;
}

export async function dispatchNotification({
  userId,
  workspaceId = null,
  taskId = null,
  type = 'reminder',
  title,
  message,
  badgeText = 'Pendlo Alert',
}) {
  const user = await User.findById(userId).select('email name notificationPrefs');
  if (!user) return null;

  const channelsSent = ['in_app'];

  if (user.notificationPrefs?.pushEnabled) {
    const pushRes = await sendPushToUser(userId, {
      title,
      body: message,
      url: '/',
    });
    if (pushRes.sent > 0) channelsSent.push('push');
  }

  if (user.notificationPrefs?.emailEnabled && user.email) {
    const mailRes = await sendGmailNotification({
      to: user.email,
      subject: `[Pendlo] ${title}`,
      title,
      message,
      badgeText,
    });
    if (mailRes.sent) channelsSent.push('email');
  }

  const notification = await Notification.create({
    userId,
    workspaceId,
    taskId,
    type,
    title,
    message,
    channelsSent,
  });

  if (ioInstance) {
    ioInstance.to(`user:${userId.toString()}`).emit('notification:new', notification);
  }

  return notification;
}
