'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('services', 'commission_rate', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 0.00
    });

    const [services] = await queryInterface.sequelize.query('SELECT id, name FROM services');
    
    for (const service of services) {
      let rate = 20.00;
      const name = service.name.toLowerCase();
      
      if (name.includes('cắt') || name.includes('tạo kiểu') || name.includes('fade')) {
        rate = Math.floor(Math.random() * (50 - 40 + 1)) + 40; // 40-50
      } else if (name.includes('uốn') || name.includes('nhuộm') || name.includes('tẩy')) {
        rate = Math.floor(Math.random() * (40 - 30 + 1)) + 30; // 30-40
      } else {
        rate = Math.floor(Math.random() * (30 - 20 + 1)) + 20; // 20-30
      }

      await queryInterface.sequelize.query(
        `UPDATE services SET commission_rate = ${rate} WHERE id = ${service.id}`
      );
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('services', 'commission_rate');
  }
};
