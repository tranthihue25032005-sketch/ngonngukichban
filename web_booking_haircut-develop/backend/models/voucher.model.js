import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Voucher = sequelize.define(
  "Voucher",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },

    name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    discountType: {
      type: DataTypes.ENUM("PERCENT", "FIXED"),
      allowNull: false,
      field: "discount_type",
    },

    discountValue: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: false,
      field: "discount_value",
    },

    maxDiscountAmount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "max_discount_amount",
    },

    minOrderAmount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "min_order_amount",
    },

    quantity: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },

    usedCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "used_count",
    },

    startDate: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "start_date",
    },

    endDate: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "end_date",
    },

    status: {
      type: DataTypes.ENUM("ACTIVE", "INACTIVE", "EXPIRED"),
      allowNull: false,
      defaultValue: "ACTIVE",
    },
  },
  {
    tableName: "vouchers",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
  },
);

export default Voucher;
