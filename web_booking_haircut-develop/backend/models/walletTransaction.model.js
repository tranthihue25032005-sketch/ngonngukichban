import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const WalletTransaction = sequelize.define(
  "WalletTransaction",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    walletId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "wallet_id",
      references: {
        model: "wallets",
        key: "id",
      },
    },
    amount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM("REFUND", "PAYMENT", "WITHDRAWAL", "TOPUP"),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "COMPLETED", "REJECTED"),
      allowNull: false,
      defaultValue: "COMPLETED",
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    bankInfo: {
      type: DataTypes.JSON,
      allowNull: true,
      field: "bank_info",
    },
  },
  {
    tableName: "wallet_transactions",
    timestamps: true,
    underscored: true,
  }
);

export default WalletTransaction;
