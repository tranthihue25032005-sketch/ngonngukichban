'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query('TRUNCATE TABLE services, service_categories RESTART IDENTITY CASCADE;');
    await queryInterface.bulkInsert('service_categories', [
      { id: 1, name: 'Cắt', description: 'Các dịch vụ cắt tóc nam chuyên nghiệp' },
      { id: 2, name: 'Uốn', description: 'Dịch vụ uốn tóc tạo kiểu hiện đại' },
      { id: 3, name: 'Nhuộm', description: 'Nhuộm tóc thời trang, phủ bạc' },
      { id: 4, name: 'Thư giãn và chăm sóc da', description: 'Gội đầu, lấy ráy tai, massage mặt' },
      { id: 5, name: 'Dưỡng tóc', description: 'Phục hồi tóc hư tổn' },
      { id: 6, name: 'Combo', description: 'Gói combo tiết kiệm' }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('service_categories', null, {});
  }
};
