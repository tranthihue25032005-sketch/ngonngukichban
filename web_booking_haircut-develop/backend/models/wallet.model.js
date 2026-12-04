import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Wallet = sequelize.define(
  "Wallet",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "customer_id",
      unique: true,
      references: {
        model: "users",
        key: "id",
      },
    },
    balance: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    tableName: "wallets",
    timestamps: true,
    underscored: true,
  }
);

export default Wallet;
