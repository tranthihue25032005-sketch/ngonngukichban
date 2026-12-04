'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // Add note column to invoices
      await queryInterface.addColumn(
        'invoices',
        'note',
        {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        { transaction }
      );

      // Add enum values to booking.payment_status if they don't exist
      // Since it is Postgres, we can add values to ENUM. 
      // Sequelize addColumn / changeColumn on ENUM in Postgres can be tricky, so we use raw query.
      // We wrap in try-catch in case it already exists (Postgres throws error if value exists and we use raw)
      
      const enumName = 'enum_bookings_payment_status';
      
      try {
        await queryInterface.sequelize.query(`ALTER TYPE "${enumName}" ADD VALUE 'CUSTOMER_NOT_PAID'`, { transaction });
      } catch (e) {
        console.log("ENUM CUSTOMER_NOT_PAID might already exist.");
      }

      try {
        await queryInterface.sequelize.query(`ALTER TYPE "${enumName}" ADD VALUE 'PARTIAL'`, { transaction });
      } catch (e) {
        console.log("ENUM PARTIAL might already exist.");
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.removeColumn('invoices', 'note', { transaction });
      // Note: Removing a value from a Postgres ENUM is generally not supported without recreating the ENUM.
      // So we leave the ENUM as is in the down migration.
      
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
