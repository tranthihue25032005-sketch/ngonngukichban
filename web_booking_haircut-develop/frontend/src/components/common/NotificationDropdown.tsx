import React, { useState, useEffect, useRef } from "react";
import { Badge, Popover, List, Typography, Button, notification } from "antd";
import { BellOutlined, CheckOutlined, CloseOutlined, DeleteOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { INotification } from "../../types/notification";
import { getNotificationsByUserId, markAsRead, markAllAsRead, deleteNotification, deleteAllNotifications } from "../../services/notification.service";
import { socketService } from "../../lib/socket";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import "dayjs/locale/en";
import relativeTime from "dayjs/plugin/relativeTime";
import { useLanguage, tl } from "../../contexts/LanguageContext";

dayjs.extend(relativeTime);
dayjs.locale("vi");

const { Text } = Typography;

interface NotificationDropdownProps {
  iconColor?: string;
}

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ iconColor = "#C8A97E" }) => {
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const isMutatingRef = useRef(false);

  const { data: notificationsData, isLoading: loading, refetch: fetchNotifications } = useQuery({
    queryKey: ["myNotifications", user?.id],
    queryFn: () => getNotificationsByUserId(user!.id),
    enabled: !!user,
    staleTime: 60 * 1000,
  });

  const notifications = notificationsData || [];

  useEffect(() => {
    if (!user) return;

    const socket = socketService.connect(user.id);

    const handleNewNotification = (rawNotif: any) => {
      const newNotif: INotification = {
        ...rawNotif,
        id: rawNotif.id,
        user_id: rawNotif.user_id ?? rawNotif.userId,
        title: rawNotif.title,
        content: rawNotif.content,
        is_read: rawNotif.is_read ?? rawNotif.isRead ?? false,
        created_at: rawNotif.created_at ?? rawNotif.createdAt ?? new Date().toISOString(),
        notification_type: rawNotif.notification_type ?? rawNotif.notificationType ?? "SYSTEM",
        reference_id: rawNotif.reference_id ?? rawNotif.referenceId ?? null,
      };

      // 1. Hiển thị Toast thông báo ở góc phải màn hình
      notification.info({
        message: newNotif.title || tl("Thông báo mới", "New notification"),
        description: newNotif.content || "",
        placement: "topRight",
        duration: 4.5,
      });

      setIsShaking(true);

      // 2. Tự động chèn thông báo mới nhất lên đầu danh sách (unshift) và bật chấm đỏ
      queryClient.setQueryData(["myNotifications", user.id], (old: INotification[] | undefined) => {
        if (!old) return [newNotif];
        if (old.some((item) => item.id === newNotif.id)) return old;
        return [newNotif, ...old];
      });
    };

    socket?.on("new_notification", handleNewNotification);
    
    // Fetch khi chuyển tab quay lại
    const handleFocus = () => fetchNotifications();
    window.addEventListener("focus", handleFocus);
    
    return () => {
      socket?.off("new_notification", handleNewNotification);
      window.removeEventListener("focus", handleFocus);
    };
  }, [user]);

  const handleOpenChange = (newVisible: boolean) => {
    setVisible(newVisible);
    if (newVisible) {
      setIsShaking(false);
      fetchNotifications();
    }
  };

  const handleNotificationClick = async (notification: INotification) => {
    setVisible(false);
    const isUnread = !notification.is_read || (notification.is_read as any) === "false";
    if (isUnread) {
      // Optimistic update ngay lập tức để người dùng thấy badge/màu sắc thay đổi luôn
      queryClient.setQueryData(["myNotifications", user?.id], (old: INotification[] | undefined) =>
        (old || []).map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      try {
        await markAsRead(notification.id);
        await fetchNotifications();
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    }
    if (notification.redirect_url) {
      navigate(notification.redirect_url);
    } else {
      const refId = notification.reference_id || (notification as any).referenceId;
      const notifType = notification.notification_type || (notification as any).notificationType;
      
      console.log("Notification Click:", { refId, notifType, role: user?.role });
      
      if (refId && ["BOOKING", "PAYMENT", "REVIEW"].includes(String(notifType).toUpperCase())) {
        const role = String(user?.role || "CUSTOMER").toUpperCase();
        if (role === "ADMIN") {
          navigate(`/admin/bookings/${refId}`);
        } else if (role === "RECEPTIONIST") {
          navigate(`/receptionist/bookings/${refId}`);
        } else if (role === "BARBER") {
          navigate(`/barber/schedule`);
        } else {
          // Fallback cho CUSTOMER và USER
          navigate(`/user/history/${refId}`);
        }
      } else if (notifType) {
         // Fallback chung
         const role = String(user?.role || "CUSTOMER").toUpperCase();
         if (role === "ADMIN") navigate(`/admin/bookings`);
         else if (role === "RECEPTIONIST") navigate(`/receptionist/bookings`);
         else navigate(`/user/history`);
      }
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user) return;
    isMutatingRef.current = true;
    queryClient.setQueryData(["myNotifications", user.id], (old: INotification[] | undefined) =>
      (old || []).map((n) => ({ ...n, is_read: true }))
    );
    try {
      await markAllAsRead(user.id);
      setTimeout(() => {
        isMutatingRef.current = false;
        queryClient.invalidateQueries({ queryKey: ["myNotifications", user.id] });
      }, 500);
    } catch (error) {
      console.error("Error marking all as read:", error);
      isMutatingRef.current = false;
    }
  };

  const handleDeleteNotification = async (e: React.MouseEvent, notificationId: number) => {
    e.stopPropagation();
    e.preventDefault();
    isMutatingRef.current = true;
    queryClient.setQueryData(["myNotifications", user?.id], (old: INotification[] | undefined) => 
      (old || []).filter((n) => n.id !== notificationId)
    );
    try {
      await deleteNotification(notificationId);
      setTimeout(() => {
        isMutatingRef.current = false;
        queryClient.invalidateQueries({ queryKey: ["myNotifications", user.id] });
      }, 500);
    } catch (error) {
      console.error("Error deleting notification:", error);
      isMutatingRef.current = false;
    }
  };

  const handleDeleteAllNotifications = async () => {
    if (!user) return;
    isMutatingRef.current = true;
    queryClient.setQueryData(["myNotifications", user.id], []);
    try {
      await deleteAllNotifications(user.id);
      setTimeout(() => {
        isMutatingRef.current = false;
        queryClient.invalidateQueries({ queryKey: ["myNotifications", user.id] });
      }, 500);
    } catch (error) {
      console.error("Error deleting all notifications:", error);
      isMutatingRef.current = false;
    } finally {
      setLoading(false);
    }
  };

  const unreadCount = (notifications || []).filter((n) => {
    const isRead = n.is_read ?? (n as any).isRead ?? false;
    return !isRead || (isRead as any) === "false";
  }).length;

  const content = (
    <div style={{ width: 350, maxHeight: 400, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 12, borderBottom: "1px solid #f0f0f0", marginBottom: 8 }}>
        <Text strong style={{ fontSize: 16 }}>{t("Thông báo", "Notifications")}</Text>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {unreadCount > 0 && (
            <Button type="link" size="small" icon={<CheckOutlined />} onClick={handleMarkAllAsRead} loading={loading} style={{ color: "#C8A97E", padding: 0 }}>
              {t("Đánh dấu đã đọc", "Mark all as read")}
            </Button>
          )}
          {(notifications || []).length > 0 && (
            <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={handleDeleteAllNotifications} loading={loading} style={{ padding: 0 }}>
              {t("Xóa tất cả", "Clear all")}
            </Button>
          )}
        </div>
      </div>
      <div style={{ overflowY: "auto", flex: 1, paddingRight: 4 }}>
        {(notifications || []).length === 0 ? (
          <div style={{ padding: "32px 0", textAlign: "center", color: "#999" }}>
            {t("Không có thông báo nào", "No notifications")}
          </div>
        ) : (
          <List
            itemLayout="horizontal"
            dataSource={notifications || []}
            renderItem={(item) => {
              const isRead = (item.is_read || (item as any).isRead) && (item.is_read as any) !== "false";
              return (
              <List.Item
                style={{
                  padding: "12px 16px",
                  cursor: "pointer",
                  backgroundColor: isRead ? "#fff" : "#f6f8fb",
                  borderBottom: "1px solid #f0f0f0",
                  transition: "background-color 0.3s",
                }}
                onClick={() => handleNotificationClick(item)}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = isRead ? "#fafafa" : "#eef2f6")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = isRead ? "#fff" : "#f6f8fb")}
              >
                <List.Item.Meta
                  title={
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Text strong={!isRead} style={{ color: isRead ? "#666" : "#222" }}>
                        {item.title}
                      </Text>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        {!isRead && (
                          <span style={{ width: 8, height: 8, backgroundColor: "#ff4d4f", borderRadius: "50%" }} />
                        )}
                        <div
                          style={{ padding: "4px", cursor: "pointer", display: "flex", alignItems: "center" }}
                          onClick={(e) => handleDeleteNotification(e, item.id)}
                        >
                          <CloseOutlined 
                            style={{ fontSize: "13px", color: "#999" }} 
                            onMouseEnter={(e) => (e.currentTarget.style.color = "#ff4d4f")}
                            onMouseLeave={(e) => (e.currentTarget.style.color = "#999")}
                          />
                        </div>
                      </div>
                    </div>
                  }
                  description={
                    <div>
                      <div style={{ color: "#555", fontSize: 13, marginBottom: 4 }}>{item.content}</div>
                      <div style={{ color: "#999", fontSize: 12 }}>{dayjs(item.created_at || (item as any).createdAt).locale(lang === "en" ? "en" : "vi").fromNow()}</div>
                    </div>
                  }
                />
              </List.Item>
              );
            }}
          />
        )}
      </div>
    </div>
  );

  return (
    <Popover
      content={content}
      trigger="click"
      open={visible}
      onOpenChange={handleOpenChange}
      placement="bottomRight"
      styles={{ body: { padding: "16px 8px 8px 16px", borderRadius: 12, boxShadow: "0 6px 16px rgba(0,0,0,0.12)" } }}
    >
      <div style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", padding: "0 12px", height: "100%" }}>
        <Badge dot={unreadCount > 0} size="small" style={{ backgroundColor: "#ff4d4f" }}>
          <BellOutlined className={isShaking ? "animate-shake" : ""} style={{ fontSize: 22, color: iconColor }} />
        </Badge>
      </div>
    </Popover>
  );
};

export default NotificationDropdown;
