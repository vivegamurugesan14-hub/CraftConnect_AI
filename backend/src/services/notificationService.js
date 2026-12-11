import Notification from '../models/Notification.js';
import User from '../models/User.js';

let ioInstance = null;

export const setSocketIO = (io) => {
  ioInstance = io;
};

export const createNotification = async ({
  recipientUserId,
  recipientRole,
  type,
  title,
  message,
  entityType = '',
  entityId = null,
  actionUrl = '',
}) => {
  const notification = await Notification.create({
    recipientUserId,
    recipientRole,
    type,
    title,
    message,
    entityType,
    entityId,
    actionUrl,
  });

  if (ioInstance) {
    ioInstance.to(`user:${String(recipientUserId)}`).emit('notification:new', notification);
  }

  return notification;
};

export const notifyAdmins = async ({ type, title, message, entityType = '', entityId = null, actionUrl = '' }) => {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  const created = await Promise.all(
    admins.map((admin) =>
      createNotification({
        recipientUserId: admin._id,
        recipientRole: 'admin',
        type,
        title,
        message,
        entityType,
        entityId,
        actionUrl,
      })
    )
  );
  return created;
};
