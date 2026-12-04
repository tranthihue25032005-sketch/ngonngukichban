import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Payment = sequelize.define(
  "Payment",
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

    paymentMethod: {
      type: DataTypes.ENUM("CASH", "BANK_TRANSFER", "MOMO", "ZALOPAY", "VNPAY", "WALLET"),
      allowNull: false,
      field: "payment_method",
    },

    amount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
    },

    transactionCode: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "transaction_code",
    },

    paymentStatus: {
      type: DataTypes.ENUM("PENDING", "SUCCESS", "FAILED", "PROCESSING", "REFUNDED"),
      allowNull: false,
      defaultValue: "PENDING",
      field: "payment_status",
    },

    paidAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "paid_at",
    },

    refundAmount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "refund_amount",
    },

    refundStatus: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED", "SUCCESS"),
      allowNull: true,
      field: "refund_status",
    },

    refundReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "refund_reason",
    },

    refundCreatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "refund_created_at",
    },

    refundedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "refunded_at",
    },
  },
  {
    tableName: "payments",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
  },
);

export default Payment;
