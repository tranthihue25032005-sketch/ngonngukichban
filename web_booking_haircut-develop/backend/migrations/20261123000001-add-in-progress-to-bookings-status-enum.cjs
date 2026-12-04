"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      ALTER TYPE "public"."enum_bookings_status" ADD VALUE IF NOT EXISTS 'IN_PROGRESS';
    `);
  },

  async down(queryInterface, Sequelize) {
    // PostgreSQL does not support removing values from an ENUM type without recreating it.
  },
};

