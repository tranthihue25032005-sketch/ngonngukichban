import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const BookingService = sequelize.define(
  "BookingService",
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

    serviceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "service_id",
      references: {
        model: "services",
        key: "id",
      },
    },

    employeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "employee_id",
      references: {
        model: "employees",
        key: "id",
      },
    },

    servicePrice: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: false,
      field: "service_price",
    },

    durationMinutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "duration_minutes",
    },

    status: {
      type: DataTypes.ENUM("PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"),
      allowNull: false,
      defaultValue: "PENDING",
    },

    startedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "started_at",
    },

    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "completed_at",
    },
  },
  {
    tableName: "booking_services",
    timestamps: false,
    underscored: true,
  },
);

export default BookingService;
