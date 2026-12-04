"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("invoice_details", "quantity", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
    });
    
    await queryInterface.addColumn("invoice_details", "total_price", {
      type: Sequelize.DECIMAL(12, 0),
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("invoice_details", "quantity");
    await queryInterface.removeColumn("invoice_details", "total_price");
  },
};
