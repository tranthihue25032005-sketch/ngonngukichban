
import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Booking = sequelize.define(
  "Booking",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    bookingCode: {
      type: DataTypes.STRING(50),
      allowNull: true,
      unique: true,
      field: "booking_code",
    },

    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "customer_id",
      references: {
        model: "users",
        key: "id",
      },
    },

    barberId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "barber_id",
      references: {
        model: "barbers",
        key: "id",
      },
    },

    voucherId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "voucher_id",
      references: {
        model: "vouchers",
        key: "id",
      },
    },

    customerName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "customer_name",
    },

    customerPhone: {
      type: DataTypes.STRING(15),
      allowNull: false,
      field: "customer_phone",
    },

    bookingDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "booking_date",
    },

    startTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: "start_time",
    },

    endTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: "end_time",
    },

    totalDuration: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "total_duration",
    },

    totalAmount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "total_amount",
    },

    depositAmount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "deposit_amount",
    },

    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    status: {
      type: DataTypes.ENUM(
        "PENDING_CONFIRMATION",
        "CONFIRMED",
        "CHECKED_IN",
        "IN_PROGRESS",
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
      ),
      allowNull: false,
      defaultValue: "PENDING_CONFIRMATION",
    },

    paymentStatus: {
      type: DataTypes.ENUM(
        "UNPAID",
        "WAITING_DEPOSIT",
        "DEPOSITED",
        "PARTIAL",
        "PAID",
        "CUSTOMER_NOT_PAID",
        "REFUNDING",
        "REFUNDED",
      ),
      allowNull: false,
      defaultValue: "UNPAID",
      field: "payment_status",
    },

    proposalStatus: {
      type: DataTypes.STRING(30),
      allowNull: true,
      field: "proposal_status",
    },

    proposalType: {
      type: DataTypes.STRING(30),
      allowNull: true,
      field: "proposal_type",
    },

    proposalData: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: "proposal_data",
    },
  },
  {
    tableName: "bookings",
    timestamps: true,
    underscored: true,
  },
);

export default Booking;
