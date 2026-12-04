import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const Employee = sequelize.define(
  "Employee",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: "user_id",
      references: {
        model: "users",
        key: "id",
      },
    },

    employeeCode: {
      type: DataTypes.STRING(30),
      allowNull: true,
      unique: true,
      field: "employee_code",
    },

    position: {
      type: DataTypes.ENUM("BARBER", "RECEPTIONIST", "ADMIN"),
      allowNull: false,
    },

    hireDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: "hire_date",
    },

    salary: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
    },

    status: {
      type: DataTypes.ENUM("ACTIVE", "INACTIVE"),
      allowNull: false,
      defaultValue: "ACTIVE",
    },
  },
  {
    tableName: "employees",
    timestamps: true,
    underscored: true,
  },
);

export default Employee;
