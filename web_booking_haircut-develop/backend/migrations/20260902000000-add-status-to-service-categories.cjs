"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("service_categories", "status", {
      type: Sequelize.ENUM("ACTIVE", "INACTIVE"),
      allowNull: false,
      defaultValue: "ACTIVE",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("service_categories", "status");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_service_categories_status";'
    );
  },
};
