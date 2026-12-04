"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("payments", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      booking_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "bookings",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      payment_method: {
        type: Sequelize.ENUM("CASH", "BANK_TRANSFER", "MOMO", "ZALOPAY"),
        allowNull: false,
      },
      amount: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: true,
      },
      transaction_code: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      payment_status: {
        type: Sequelize.ENUM("PENDING", "SUCCESS", "FAILED", "PROCESSING", "REFUNDED"),
        allowNull: false,
        defaultValue: "PENDING",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      paid_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      refund_amount: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: true,
      },
      refund_status: {
        type: Sequelize.ENUM("PENDING", "APPROVED", "REJECTED", "SUCCESS"),
        allowNull: true,
      },
      refund_reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      refund_created_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      refunded_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("payments");
  },
};
