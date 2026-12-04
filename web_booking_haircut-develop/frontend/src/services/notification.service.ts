import axiosClient from "../api/axiosClient";
import { INotification } from "../types/notification";

const RESOURCE = "/notifications";

export const getNotificationsByUserId = async (userId: number): Promise<INotification[]> => {
  try {
    const response = await axiosClient.get(`${RESOURCE}?user_id=${userId}&_sort=created_at&_order=desc`);
    if (Array.isArray(response.data)) {
      return response.data;
    }
    if (response.data && Array.isArray(response.data.notifications)) {
      return response.data.notifications;
    }
    return [];
  } catch (error) {
    console.error("Error in getNotificationsByUserId:", error);
    return [];
  }
};

export const markAsRead = async (notificationId: number): Promise<INotification> => {
  const response = await axiosClient.put(`${RESOURCE}/${notificationId}/read`);
  return response.data.notification || response.data;
};

export const markAllAsRead = async (_userId?: number): Promise<void> => {
  await axiosClient.put(`${RESOURCE}/read-all`);
};

export const createNotification = async (
  payload: Omit<INotification, "id" | "created_at" | "is_read">
): Promise<INotification> => {
  const newNotification = {
    ...payload,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  const response = await axiosClient.post(RESOURCE, newNotification);
  return response.data;
};

export const deleteNotification = async (notificationId: number): Promise<void> => {
  await axiosClient.delete(`${RESOURCE}/${notificationId}`);
};

export const deleteAllNotifications = async (_userId?: number): Promise<void> => {
  await axiosClient.delete(RESOURCE);
};

