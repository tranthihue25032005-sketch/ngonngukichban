"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("hairstyles", {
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
        allowNull: true,
      },
      face_shape: {
        type: Sequelize.ENUM(
          "OVAL",
          "ROUND",
          "SQUARE",
          "HEART",
          "DIAMOND",
          "LONG",
        ),
        allowNull: true,
      },
      recommended_age_group: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      trend_score: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      suitability_score: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("hairstyles");
  },
};
