import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', default: null },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    type: {
      type: String,
      enum: ['reminder', 'overdue', 'assigned', 'comment', 'team'],
      default: 'reminder',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false, index: true },
    channelsSent: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
