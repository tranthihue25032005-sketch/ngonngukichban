import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Barber = sequelize.define(
  "Barber",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    employeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: "employee_id",
      references: {
        model: "employees",
        key: "id",
      },
    },

    level: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    averageRating: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: false,
      defaultValue: 0,
      field: "average_rating",
    },

    totalReviews: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      field: "total_reviews",
    },
  },
  {
    tableName: "barbers",
    timestamps: true,
    underscored: true,
  },
);

export default Barber;
