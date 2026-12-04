import { Notification } from "../../../models/index.js";
import { asyncHandler } from "../../lib/asyncHandler.js";

export const getUserNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const { count, rows: notifications } = await Notification.findAndCountAll({
    where: { userId },
    order: [["created_at", "DESC"]],
    limit: parseInt(limit),
    offset: parseInt(offset),
  });

  const unreadCount = await Notification.count({
    where: { userId, isRead: false },
  });

  return res.status(200).json({
    totalItems: count,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    unreadCount,
    notifications,
  });
});

export const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const notification = await Notification.findOne({
    where: { id, userId },
  });

  if (!notification) {
    return res.status(404).json({
      message: "Không tìm thấy thông báo",
    });
  }

  notification.isRead = true;
  await notification.save();

  return res.status(200).json({
    message: "Đã đánh dấu đọc",
    notification,
  });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  await Notification.update(
    { isRead: true },
    { where: { userId, isRead: false } },
  );

  return res.status(200).json({
    message: "Đã đánh dấu đọc toàn bộ thông báo",
  });
});

export const create = asyncHandler(async (req, res) => {
  const { userId, title, content, notificationType, referenceId, redirectUrl } =
    req.body;

  const notification = await Notification.create({
    userId,
    title,
    content,
    notificationType,
    redirectUrl,
    referenceId,
  });

  return res.status(201).json({
    message: "Tạo thông báo thành công",
    notification,
  });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const deleted = await Notification.destroy({ where: { id, userId } });
  if (!deleted) {
    return res.status(404).json({ message: "Không tìm thấy thông báo" });
  }
  return res.status(200).json({ message: "Xóa thông báo thành công" });
});

export const deleteAllNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  await Notification.destroy({ where: { userId } });
  return res.status(200).json({ message: "Đã xóa toàn bộ thông báo" });
});
