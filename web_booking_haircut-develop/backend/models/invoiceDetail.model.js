import { DataTypes } from "sequelize";
import { sequelize } from "../src/config/database.js";

const InvoiceDetail = sequelize.define(
  "InvoiceDetail",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    invoiceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "invoice_id",
      references: {
        model: "invoices",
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

    serviceName: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "service_name",
    },

    servicePrice: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "service_price",
    },

    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },

    totalPrice: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: true,
      field: "total_price",
    },
  },
  {
    tableName: "invoice_details",
    timestamps: false,
    underscored: true,
  },
);

export default InvoiceDetail;
