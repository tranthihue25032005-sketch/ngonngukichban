'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('bookings');
    
    if (!tableInfo.proposal_status) {
      await queryInterface.addColumn('bookings', 'proposal_status', {
        type: Sequelize.STRING(30),
        allowNull: true,
      });
    }
    if (!tableInfo.proposal_type) {
      await queryInterface.addColumn('bookings', 'proposal_type', {
        type: Sequelize.STRING(30),
        allowNull: true,
      });
    }
    if (!tableInfo.proposal_data) {
      await queryInterface.addColumn('bookings', 'proposal_data', {
        type: Sequelize.JSONB,
        allowNull: true,
      });
    }
  },

  async down (queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('bookings');
    
    if (tableInfo.proposal_status) {
      await queryInterface.removeColumn('bookings', 'proposal_status');
    }
    if (tableInfo.proposal_type) {
      await queryInterface.removeColumn('bookings', 'proposal_type');
    }
    if (tableInfo.proposal_data) {
      await queryInterface.removeColumn('bookings', 'proposal_data');
    }
  }
};
