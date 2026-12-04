'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('services', [
      // 1. Cắt
      {
        category_id: 1,
        name: 'Cắt tóc nam',
        image_url: '/customer/img/barber.jpg',
        description: 'Dịch vụ cắt tóc nam chuyên nghiệp, tạo kiểu chuẩn form.',
        duration_minutes: 50,
        price: 120000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: false,
        deposit_percent: 0,


      },
      {
        category_id: 1,
        name: 'Cắt trẻ em',
        image_url: '/customer/img/kids.jpg',
        description: 'Dịch vụ cắt tóc dành riêng cho trẻ em, nhẹ nhàng và an toàn.',
        duration_minutes: 30,
        price: 60000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: false,
        deposit_percent: 0,


      },

      // 2. Uốn
      {
        category_id: 2,
        name: 'Uốn tiêu chuẩn',
        image_url: '/customer/img/about.jpg',
        description: 'Uốn tạo kiểu cơ bản giữ nếp lâu dài.',
        duration_minutes: 80,
        price: 349000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: true,
        deposit_percent: 30,


      },
      {
        category_id: 2,
        name: 'Uốn cao cấp',
        image_url: '/customer/img/barber.jpg',
        description: 'Sử dụng thuốc uốn cao cấp, bảo vệ tóc và lên form chuẩn.',
        duration_minutes: 80,
        price: 499000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: true,
        deposit_percent: 30,


      },
      {
        category_id: 2,
        name: 'Uốn prem lock',
        image_url: '/customer/img/about2.jpg',
        description: 'Kiểu uốn Premlock phong cách đường phố cá tính.',
        duration_minutes: 180,
        price: 799000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: true,
        deposit_percent: 50,


      },
      {
        category_id: 2,
        name: 'Uốn xu hướng',
        image_url: '/customer/img/about.jpg',
        description: 'Cập nhật các kiểu uốn hot trend hiện tại.',
        duration_minutes: 80,
        price: 499000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: true,
        deposit_percent: 30,


      },
      {
        category_id: 2,
        name: 'Ép side',
        image_url: '/customer/img/barber.jpg',
        description: 'Ép side vào nếp, giảm độ phồng 2 bên tai.',
        duration_minutes: 50,
        price: 299000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: false,
        deposit_percent: 0,


      },

      // 3. Nhuộm
      {
        category_id: 3,
        name: 'Nhuộm màu tiêu chuẩn',
        image_url: '/customer/img/about2.jpg',
        description: 'Nhuộm các tone màu tối, trầm không cần tẩy.',
        duration_minutes: 80,
        price: 299000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: true,
        deposit_percent: 30,


      },
      {
        category_id: 3,
        name: 'Nhuộm thời trang',
        image_url: '/customer/img/about3.jpg',
        description: 'Nhuộm các tone màu sáng, cá tính (có thể cần tẩy).',
        duration_minutes: 80,
        price: 499000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: true,
        deposit_percent: 30,


      },
      {
        category_id: 3,
        name: 'Nhuộm xu hướng',
        image_url: '/customer/img/about2.jpg',
        description: 'Nhuộm highlight, balayage hoặc các màu hot trend.',
        duration_minutes: 80,
        price: 499000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: true,
        deposit_percent: 30,


      },
      {
        category_id: 3,
        name: 'Nhuộm phủ bạc',
        image_url: '/customer/img/about.jpg',
        description: 'Phủ bạc đen mượt tự nhiên, thuốc nhuộm an toàn.',
        duration_minutes: 50,
        price: 199000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: false,
        deposit_percent: 0,


      },
      {
        category_id: 3,
        name: 'Tẩy',
        image_url: '/customer/img/about3.jpg',
        description: 'Dịch vụ tẩy tóc để nhuộm các màu sáng.',
        duration_minutes: 50,
        price: 199000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: false,
        deposit_percent: 0,


      },

      // 4. Thư giãn và chăm sóc da
      {
        category_id: 4,
        name: 'Gội thư giãn',
        image_url: '/customer/img/about3.jpg',
        description: 'Gội đầu với dầu gội thảo dược thư giãn da đầu.',
        duration_minutes: 20,
        price: 59000,
        status: 'ACTIVE',
        is_spa: true,
        is_deposit_required: false,
        deposit_percent: 0,


      },
      {
        category_id: 4,
        name: 'Gội thư giãn cổ vai gáy',
        image_url: '/customer/img/about3.jpg',
        description: 'Gội đầu kết hợp massage ấn huyệt vùng cổ vai gáy giảm mỏi mệt.',
        duration_minutes: 30,
        price: 99000,
        status: 'ACTIVE',
        is_spa: true,
        is_deposit_required: false,
        deposit_percent: 0,


      },
      {
        category_id: 4,
        name: 'Lấy ráy tai',
        image_url: '/customer/img/about2.jpg',
        description: 'Lấy ráy tai chuyên nghiệp, an toàn, sảng khoái.',
        duration_minutes: 20,
        price: 70000,
        status: 'ACTIVE',
        is_spa: true,
        is_deposit_required: false,
        deposit_percent: 0,


      },
      {
        category_id: 4,
        name: 'Chăm sóc da mặt',
        image_url: '/customer/img/about3.jpg',
        description: 'Rửa mặt, tẩy da chết, massage mặt, đắp mặt nạ thư giãn.',
        duration_minutes: 30,
        price: 99000,
        status: 'ACTIVE',
        is_spa: true,
        is_deposit_required: false,
        deposit_percent: 0,


      },

      // 5. Dưỡng tóc
      {
        category_id: 5,
        name: 'Dưỡng tóc phục hồi lipid bond',
        image_url: '/customer/img/about.jpg',
        description: 'Liệu trình phục hồi chuyên sâu cấu trúc tóc hư tổn.',
        duration_minutes: 50,
        price: 149000,
        status: 'ACTIVE',
        is_spa: false,
        is_deposit_required: false,
        deposit_percent: 0,


      },

      // 6. Combo
      {
        category_id: 6,
        name: 'Combo cắt + combo gội đầu dưỡng sinh',
        image_url: '/customer/img/barber.jpg',
        description: 'Trọn gói cắt tóc tạo kiểu và gội đầu thư giãn dưỡng sinh.',
        duration_minutes: 60,
        price: 129000,
        status: 'ACTIVE',
        is_spa: true,
        is_deposit_required: false,
        deposit_percent: 0,


      },
      {
        category_id: 6,
        name: 'Combo cắt + combo gội đầu dưỡng sinh + combo lấy ráy tai',
        image_url: '/customer/img/about2.jpg',
        description: 'Gói chăm sóc toàn diện: Cắt tóc, gội dưỡng sinh và lấy ráy tai thư giãn.',
        duration_minutes: 80,
        price: 159000,
        status: 'ACTIVE',
        is_spa: true,
        is_deposit_required: false,
        deposit_percent: 0,


      },
      {
        category_id: 6,
        name: 'Combo cắt + combo gội đầu dưỡng sinh + combo lấy ráy tai + chăm sóc da mặt',
        image_url: '/customer/img/about3.jpg',
        description: 'Gói chăm sóc cao cấp nhất: Cắt tóc, gội dưỡng sinh, lấy ráy tai và massage đắp mặt nạ.',
        duration_minutes: 110,
        price: 199000,
        status: 'ACTIVE',
        is_spa: true,
        is_deposit_required: false,
        deposit_percent: 0,


      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('services', null, {});
  }
};
