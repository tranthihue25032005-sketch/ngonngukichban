'use strict';
const bcrypt = require('bcrypt');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const passwordHash = await bcrypt.hash('123456', 10);

    // 1. Thêm 4 Users cho 4 Barber
    const usersData = [
      {
        email: 'anhtm@barber.com',
        password_hash: passwordHash,
        full_name: 'Alex Tuấn',
        phone: '0900000010',
        role: 'BARBER',
        status: 'ACTIVE',
        avatar_url: '/img/hairstyles/3.jpg',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        email: 'congnv@barber.com',
        password_hash: passwordHash,
        full_name: 'Kevin Phong',
        phone: '0900000011',
        role: 'BARBER',
        status: 'ACTIVE',
        avatar_url: '/img/hairstyles/5.jpg',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        email: 'dungtx@barber.com',
        password_hash: passwordHash,
        full_name: 'Tony Vũ',
        phone: '0900000012',
        role: 'BARBER',
        status: 'ACTIVE',
        avatar_url: '/img/hairstyles/2.jpg',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        email: 'quyennv@barber.com',
        password_hash: passwordHash,
        full_name: 'Hoàng Fade',
        phone: '0900000013',
        role: 'BARBER',
        status: 'ACTIVE',
        avatar_url: '/img/hairstyles/1.jpg',
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('users', usersData);

    const emails = usersData.map(u => u.email);
    const newUsers = await queryInterface.sequelize.query(
      `SELECT id, email FROM users WHERE email IN ('${emails.join("','")}');`
    );
    const userIdMap = {};
    newUsers[0].forEach(u => userIdMap[u.email] = u.id);

    // 2. Thêm 4 Employees
    const employeesData = [
      {
        user_id: userIdMap['anhtm@barber.com'],
        employee_code: 'EMP-001',
        position: 'BARBER',
        hire_date: new Date('2024-01-01'),
        salary: 10000000,
        status: 'ACTIVE',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        user_id: userIdMap['congnv@barber.com'],
        employee_code: 'EMP-002',
        position: 'BARBER',
        hire_date: new Date('2025-01-01'),
        salary: 7000000,
        status: 'ACTIVE',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        user_id: userIdMap['dungtx@barber.com'],
        employee_code: 'EMP-003',
        position: 'BARBER',
        hire_date: new Date('2023-01-01'),
        salary: 12000000,
        status: 'ACTIVE',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        user_id: userIdMap['quyennv@barber.com'],
        employee_code: 'EMP-004',
        position: 'BARBER',
        hire_date: new Date('2022-01-01'),
        salary: 20000000,
        status: 'ACTIVE',
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('employees', employeesData);

    const empCodes = employeesData.map(e => e.employee_code);
    const newEmployees = await queryInterface.sequelize.query(
      `SELECT id, employee_code FROM employees WHERE employee_code IN ('${empCodes.join("','")}');`
    );
    const empIdMap = {};
    newEmployees[0].forEach(e => empIdMap[e.employee_code] = e.id);

    // 3. Thêm 4 Barbers
    const barbersData = [
      {
        employee_id: empIdMap['EMP-001'],
        level: 'Senior',
        description: 'Chuyên gia cắt tóc nam',
        average_rating: 4.8,
        total_reviews: 315,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        employee_id: empIdMap['EMP-002'],
        level: 'Senior',
        description: 'Thợ cắt tóc tạo kiểu chuẩn form, chuyên nghiệp',
        average_rating: 4.7,
        total_reviews: 289,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        employee_id: empIdMap['EMP-003'],
        level: 'Senior',
        description: 'Chuyên gia tạo mẫu tóc',
        average_rating: 4.8,
        total_reviews: 342,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        employee_id: empIdMap['EMP-004'],
        level: 'Master',
        description: 'Bậc thầy cắt fade, kỹ thuật hoàn hảo',
        average_rating: 4.9,
        total_reviews: 410,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await queryInterface.bulkInsert('barbers', barbersData);

    const empIds = barbersData.map(b => b.employee_id);
    const newBarbers = await queryInterface.sequelize.query(
      `SELECT id, employee_id FROM barbers WHERE employee_id IN (${empIds.join(",")});`
    );
    const barberIdMap = {};
    newBarbers[0].forEach(b => barberIdMap[b.employee_id] = b.id);

    // 4. Thêm BarberSchedules
    const schedules = [];
    const today = new Date();
    
    // Trần Mạnh Ánh (Senior - EMP-001): Lịch full 7 ngày, 08:00 - 18:00
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      schedules.push({
        barber_id: barberIdMap[empIdMap['EMP-001']],
        work_date: d.toISOString().split('T')[0],
        start_time: '08:00:00',
        end_time: '18:00:00',
        created_at: new Date()
      });
    }

    // Nguyễn Văn Công (Junior - EMP-002): Lịch full 7 ngày, 08:00 - 20:00
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      schedules.push({
        barber_id: barberIdMap[empIdMap['EMP-002']],
        work_date: d.toISOString().split('T')[0],
        start_time: '08:00:00',
        end_time: '20:00:00',
        created_at: new Date()
      });
    }

    // Trần Xuân Dũng (Senior - EMP-003): Nghỉ ngày mai (i = 1), còn lại làm 09:00 - 18:00
    for (let i = 0; i < 7; i++) {
      if (i === 1) continue; 
      const d = new Date();
      d.setDate(today.getDate() + i);
      schedules.push({
        barber_id: barberIdMap[empIdMap['EMP-003']],
        work_date: d.toISOString().split('T')[0],
        start_time: '09:00:00',
        end_time: '18:00:00',
        created_at: new Date()
      });
    }

    // Ngô Văn Quyền (Master - EMP-004): Chỉ làm hôm nay, ngày mốt, 10:00 - 20:00
    for (let i of [0, 2, 4]) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      schedules.push({
        barber_id: barberIdMap[empIdMap['EMP-004']],
        work_date: d.toISOString().split('T')[0],
        start_time: '10:00:00',
        end_time: '20:00:00',
        created_at: new Date()
      });
    }

    await queryInterface.bulkInsert('barber_schedules', schedules);

    // 5. Thêm 4 Vouchers
    await queryInterface.bulkInsert('vouchers', [
      {
        code: 'SALE50',
        name: 'Giảm giá 50K',
        description: 'Giảm 50K cho đơn hàng từ 200K',
        discount_type: 'FIXED',
        discount_value: 50000,
        min_order_amount: 200000,
        quantity: 100,
        used_count: 0,
        status: 'ACTIVE',
        created_at: new Date()
      },
      {
        code: 'DISCOUNT10',
        name: 'Giảm 10%',
        description: 'Giảm 10% cho mọi đơn hàng (tối đa 30K)',
        discount_type: 'PERCENT',
        discount_value: 10,
        max_discount_amount: 30000,
        min_order_amount: 0,
        quantity: 50,
        used_count: 0,
        status: 'ACTIVE',
        created_at: new Date()
      },
      {
        code: 'VIP100K',
        name: 'Giảm 100K VIP',
        description: 'Giảm 100K cho đơn từ 500K',
        discount_type: 'FIXED',
        discount_value: 100000,
        max_discount_amount: null,
        min_order_amount: 500000,
        quantity: 20,
        used_count: 0,
        status: 'ACTIVE',
        created_at: new Date()
      },
      {
        code: 'NEWBIE',
        name: 'Bạn mới giảm 20%',
        description: 'Giảm 20% cho khách mới (tối đa 50K)',
        discount_type: 'PERCENT',
        discount_value: 20,
        max_discount_amount: 50000,
        min_order_amount: 150000,
        quantity: 100,
        used_count: 0,
        status: 'ACTIVE',
        created_at: new Date()
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('vouchers', null, {});
    await queryInterface.bulkDelete('barber_schedules', null, {});
    await queryInterface.bulkDelete('barbers', null, {});
    await queryInterface.bulkDelete('employees', {
      employee_code: ['EMP-001', 'EMP-002', 'EMP-003', 'EMP-004']
    });
    await queryInterface.bulkDelete('users', {
      email: ['anhtm@barber.com', 'congnv@barber.com', 'dungtx@barber.com', 'quyennv@barber.com']
    });
  }
};
