import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const ServiceReview = sequelize.define(
  "ServiceReview",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    reviewId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "review_id",
      references: {
        model: "reviews",
        key: "id",
      },
    },

    bookingServiceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "booking_service_id",
      references: {
        model: "booking_services",
        key: "id",
      },
    },

    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: "service_reviews",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
  },
);

export default ServiceReview;
