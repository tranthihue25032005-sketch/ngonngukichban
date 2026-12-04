import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const FaceAnalysis = sequelize.define(
  "FaceAnalysis",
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
      references: {
        model: "users",
        key: "id",
      },
    },

    imageUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "image_url",
    },

    detectedFaceShape: {
      type: DataTypes.ENUM("OVAL", "ROUND", "SQUARE", "HEART", "DIAMOND", "LONG"),
      allowNull: true,
      field: "detected_face_shape",
    },

    confidenceScore: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      field: "confidence_score",
    },

    analyzedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "analyzed_at",
    },
  },
  {
    tableName: "face_analyses",
    timestamps: false,
    underscored: true,
  },
);

export default FaceAnalysis;
