import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Conversation = sequelize.define(
  "Conversation",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    sessionId: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      field: "session_id",
    },
    status: {
      type: DataTypes.ENUM("ACTIVE", "CLOSED"),
      allowNull: false,
      defaultValue: "ACTIVE",
    },
    customerName: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "customer_name",
      defaultValue: "Khách vãng lai",
    },
  },
  {
    tableName: "conversations",
    timestamps: true,
    underscored: true,
  }
);

export default Conversation;
