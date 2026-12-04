import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Message = sequelize.define(
  "Message",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    conversationId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "conversation_id",
      references: {
        model: "conversations",
        key: "id",
      },
    },
    senderRole: {
      type: DataTypes.ENUM("user", "admin", "model"),
      allowNull: false,
      field: "sender_role",
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
  {
    tableName: "messages",
    timestamps: true,
    underscored: true,
  }
);

export default Message;
