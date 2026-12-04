"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Cập nhật data cũ để phù hợp với ENUM mới
    await queryInterface.sequelize.query(`
      UPDATE "services" SET "status" = 'ACTIVE' WHERE "status" = 'Đang hoạt động';
      UPDATE "services" SET "status" = 'INACTIVE' WHERE "status" = 'Ngừng hoạt động';
    `);

    // 2. Tạo Enum type và Thay đổi type của column với USING
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "public"."enum_services_status" CASCADE;
      CREATE TYPE "public"."enum_services_status" AS ENUM('ACTIVE', 'INACTIVE');
      ALTER TABLE "services" ALTER COLUMN "status" DROP DEFAULT;
      ALTER TABLE "services" 
        ALTER COLUMN "status" TYPE "public"."enum_services_status" 
        USING "status"::"public"."enum_services_status",
        ALTER COLUMN "status" SET DEFAULT 'ACTIVE',
        ALTER COLUMN "status" SET NOT NULL;
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn("services", "status", {
      type: Sequelize.STRING(50),
      defaultValue: "Đang hoạt động",
    });

    await queryInterface.sequelize.query(`
      UPDATE "services" SET "status" = 'Đang hoạt động' WHERE "status" = 'ACTIVE';
      UPDATE "services" SET "status" = 'Ngừng hoạt động' WHERE "status" = 'INACTIVE';
    `);

    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_services_status";');
  },
};
