import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";
import { getIO } from "../src/config/socket.js";

const Notification = sequelize.define(
  "Notification",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "user_id",
      references: {
        model: "users",
        key: "id",
      },
    },

    title: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    content: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    notificationType: {
      type: DataTypes.ENUM("BOOKING", "PAYMENT", "REVIEW", "SYSTEM"),
      allowNull: false,
      field: "notification_type",
    },

    referenceId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "reference_id",
    },

    redirectUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "redirect_url",
    },

    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_read",
    },
  },
  {
    tableName: "notifications",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
    hooks: {
      afterCreate: (notification) => {
        try {
          const io = getIO();
          if (io && notification.userId) {
            io.to(`user_${notification.userId}`).emit("new_notification", notification);
          }
        } catch {
          // Ignore if socket io is not initialized
        }
      },
      afterBulkCreate: (notifications) => {
        try {
          console.log("[Notification Hook] afterBulkCreate triggered with", notifications.length, "items.");
          const io = getIO();
          if (io && Array.isArray(notifications)) {
            for (const notification of notifications) {
              console.log("[Notification Hook] Emitting to user:", notification.userId, "or user_id:", notification.user_id);
              if (notification.userId || notification.user_id) {
                const targetUserId = notification.userId || notification.user_id;
                io.to(`user_${targetUserId}`).emit("new_notification", notification);
              }
            }
          }
        } catch (error) {
          console.error("[Notification Hook] afterBulkCreate error:", error);
        }
      },
    },
  },
);

export default Notification;
