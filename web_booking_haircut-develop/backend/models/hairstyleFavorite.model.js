import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const HairstyleFavorite = sequelize.define(
  "HairstyleFavorite",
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

    hairstyleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "hairstyle_id",
      references: {
        model: "hairstyles",
        key: "id",
      },
    },
  },
  {
    tableName: "hairstyle_favorites",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
  },
);

export default HairstyleFavorite;
