import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const HairstyleImage = sequelize.define(
  "HairstyleImage",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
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

    imageUrl: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: "image_url",
    },

    overlayPngUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "overlay_png_url",
    },

    displayOrder: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "display_order",
    },
  },
  {
    tableName: "hairstyle_images",
    timestamps: false,
    underscored: true,
  },
);

export default HairstyleImage;
