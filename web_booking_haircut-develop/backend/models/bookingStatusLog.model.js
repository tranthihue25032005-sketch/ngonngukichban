import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const BookingStatusLog = sequelize.define(
  "BookingStatusLog",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    bookingId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "booking_id",
      references: {
        model: "bookings",
        key: "id",
      },
    },

    changedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "changed_by",
      references: {
        model: "users",
        key: "id",
      },
    },

    oldStatus: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: "old_status",
    },

    newStatus: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: "new_status",
    },

    changeReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "change_reason",
    },

    changedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "changed_at",
    },
  },
  {
    tableName: "booking_status_logs",
    timestamps: false,
    underscored: true,
  },
);

export default BookingStatusLog;
