import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Invoice = sequelize.define(
  "Invoice",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    invoiceCode: {
      type: DataTypes.STRING(50),
      allowNull: true,
      unique: true,
      field: "invoice_code",
    },

    bookingId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: "booking_id",
      references: {
        model: "bookings",
        key: "id",
      },
    },

    receptionistId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "receptionist_id",
      references: {
        model: "employees",
        key: "id",
      },
    },

    voucherDiscount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "voucher_discount",
    },

    subtotal: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
    },

    discountAmount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "discount_amount",
    },

    totalAmount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "total_amount",
    },

    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "invoices",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
  },
);

export default Invoice;
