import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Review = sequelize.define(
  "Review",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    bookingId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: "booking_id",
      references: {
        model: "bookings",
        key: "id",
      },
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

    barberId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "barber_id",
      references: {
        model: "barbers",
        key: "id",
      },
    },

    barberRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "barber_rating",
    },

    comment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    imageUrl: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "image_url",
    },

    status: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED"),
      allowNull: false,
      defaultValue: "PENDING",
    },
  },
  {
    tableName: "reviews",
    timestamps: true,
    underscored: true,
  },
);

export default Review;
