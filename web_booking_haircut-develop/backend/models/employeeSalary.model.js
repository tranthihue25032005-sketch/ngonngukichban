import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const EmployeeSalary = sequelize.define(
  "EmployeeSalary",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    employeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "employee_id",
      references: {
        model: "users",
        key: "id",
      },
    },
    salaryMonth: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "salary_month",
    },
    basicSalary: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      field: "basic_salary",
    },
    bonus: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    deduction: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    totalSalary: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      field: "total_salary",
    },
    status: {
      type: DataTypes.ENUM("UNPAID", "PAID"),
      allowNull: false,
      defaultValue: "UNPAID",
    },
    paidAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "paid_at",
    },
  },
  {
    tableName: "employee_salaries",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

export default EmployeeSalary;
