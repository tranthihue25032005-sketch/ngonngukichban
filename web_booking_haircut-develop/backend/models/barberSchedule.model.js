import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const BarberSchedule = sequelize.define(
  "BarberSchedule",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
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

    workDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "work_date",
    },

    startTime: {
      type: DataTypes.TIME,
      allowNull: true,
      field: "start_time",
    },

    endTime: {
      type: DataTypes.TIME,
      allowNull: true,
      field: "end_time",
    },

    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'WORKING',
    },
  },
  {
    tableName: "barber_schedules",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    underscored: true,
  },
);

export default BarberSchedule;
