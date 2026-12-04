"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("face_analyses", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      customer_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      image_url: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      detected_face_shape: {
        type: Sequelize.ENUM("OVAL", "ROUND", "SQUARE", "HEART", "DIAMOND", "LONG"),
        allowNull: true,
      },
      confidence_score: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
      },
      analyzed_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("face_analyses");
  },
};
