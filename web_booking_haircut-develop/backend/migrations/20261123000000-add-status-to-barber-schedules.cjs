"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("barber_schedules", "status", {
      type: Sequelize.STRING(20),
      allowNull: false,
      defaultValue: "WORKING",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("barber_schedules", "status");
  },
};

