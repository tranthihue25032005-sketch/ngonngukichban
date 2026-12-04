import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Hairstyle = sequelize.define(
  "Hairstyle",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    faceShape: {
      type: DataTypes.ENUM(
        "OVAL",
        "ROUND",
        "SQUARE",
        "HEART",
        "DIAMOND",
        "LONG",
      ),
      allowNull: true,
      field: "face_shape",
    },

    recommendedAgeGroup: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: "recommended_age_group",
    },

    trendScore: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "trend_score",
    },

    suitabilityScore: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "suitability_score",
    },
  },
  {
    tableName: "hairstyles",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
  },
);

export default Hairstyle;
