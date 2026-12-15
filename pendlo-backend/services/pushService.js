import webpush from 'web-push';
import PushSubscription from '../models/PushSubscription.js';

let vapidConfigured = false;

export function initWebPush() {
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:hello@pendlo.app';

  if (pub && priv) {
    webpush.setVapidDetails(subject, pub, priv);
    vapidConfigured = true;
  }
  return vapidConfigured;
}

export function isPushConfigured() {
  return vapidConfigured;
}

export async function sendPushToUser(userId, payload) {
  if (!vapidConfigured) {
    return { sent: 0, reason: 'vapid_not_configured' };
  }

  const subs = await PushSubscription.find({ userId });
  if (!subs.length) return { sent: 0, reason: 'no_subscriptions' };

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || '/',
  });

  let sentCount = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          body
        );
        sentCount += 1;
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
        } else {
          console.error('Push send error:', err.message);
        }
      }
    })
  );

  return { sent: sentCount };
}
