'use strict';

module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable("service_categories", {
      id: { 
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
      }
    })
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable("service_categories");
  }
};
