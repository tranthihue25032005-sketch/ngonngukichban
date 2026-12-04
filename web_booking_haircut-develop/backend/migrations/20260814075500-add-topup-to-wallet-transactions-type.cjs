'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_wallet_transactions_type" ADD VALUE IF NOT EXISTS 'TOPUP';
    `);
  },

  async down (queryInterface, Sequelize) {
    // PostgreSQL doesn't support removing values from an ENUM easily.
    // In a real down migration, you'd have to rename the type, create a new one, update columns, and drop the old type.
    console.log("Cannot easily remove ENUM value in Postgres down migration.");
  }
};
