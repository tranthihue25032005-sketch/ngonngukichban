import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },

    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "password_hash",
    },

    fullName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "full_name",
    },

    phone: {
      type: DataTypes.STRING(20),
      unique: true,
    },

    avatarUrl: {
      type: DataTypes.TEXT,
      field: "avatar_url",
    },

    gender: {
      type: DataTypes.STRING(20),
    },

    dateOfBirth: {
      type: DataTypes.DATEONLY,
      field: "date_of_birth",
    },

    role: {
      type: DataTypes.ENUM("CUSTOMER", "BARBER", "RECEPTIONIST", "ADMIN"),
      allowNull: false,
      defaultValue: "CUSTOMER",
    },

    status: {
      type: DataTypes.ENUM("ACTIVE", "INACTIVE", "BLOCKED"),
      allowNull: false,
      defaultValue: "ACTIVE",
    },
  },
  {
    tableName: "users",
    timestamps: true,
    underscored: true,
  },
);

export default User;
