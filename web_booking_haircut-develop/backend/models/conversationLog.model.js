import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const ConversationLog = sequelize.define(
  "ConversationLog",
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
    actionTitle: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "action_title",
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    performedBy: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "performed_by",
      defaultValue: "Hệ thống",
    },
  },
  {
    tableName: "conversation_logs",
    timestamps: true,
    updatedAt: false, // Only need createdAt for logs
    underscored: true,
  }
);

export default ConversationLog;
