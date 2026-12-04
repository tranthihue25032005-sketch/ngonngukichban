"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      ALTER TYPE "public"."enum_payments_payment_method" ADD VALUE IF NOT EXISTS 'WALLET';
    `);
  },

  async down(queryInterface, Sequelize) {
    // Note: PostgreSQL does not support removing values from an ENUM type easily
    // without recreating the type, so down migration is a no-op here.
  },
};
