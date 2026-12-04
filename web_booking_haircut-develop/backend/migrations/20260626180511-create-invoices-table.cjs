"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("invoices", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      invoice_code: {
        type: Sequelize.STRING(50),
        allowNull: true,
        unique: true,
      },
      booking_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: {
          model: "bookings",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      receptionist_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: "employees",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      voucher_discount: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: true,
      },
      subtotal: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: true,
      },
      discount_amount: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: true,
      },
      total_amount: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("invoices");
  },
};
