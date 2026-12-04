const bcrypt = require('bcrypt');

module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('123456', 10);

    await queryInterface.bulkInsert(
      'users',
      [
        {
          email: 'customer@gmail.com',
          password_hash: passwordHash,
          full_name: 'Demo Customer',
          phone: '0900000001',
          avatar_url: null,
          gender: 'MALE',
          date_of_birth: new Date('2000-01-01'),
          role: 'CUSTOMER',
          status: 'ACTIVE',
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          email: 'barber@gmail.com',
          password_hash: passwordHash,
          full_name: 'Demo Barber',
          phone: '0900000002',
          avatar_url: null,
          gender: 'MALE',
          date_of_birth: new Date('1998-05-10'),
          role: 'BARBER',
          status: 'ACTIVE',
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          email: 'receptionist@gmail.com',
          password_hash: passwordHash,
          full_name: 'Demo Receptionist',
          phone: '0900000003',
          avatar_url: null,
          gender: 'FEMALE',
          date_of_birth: new Date('1999-08-20'),
          role: 'RECEPTIONIST',
          status: 'ACTIVE',
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          email: 'admin@gmail.com',
          password_hash: passwordHash,
          full_name: 'System Admin',
          phone: '0900000004',
          avatar_url: null,
          gender: 'MALE',
          date_of_birth: new Date('1995-12-01'),
          role: 'ADMIN',
          status: 'ACTIVE',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      {}
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      'users',
      {
        email: [
          'customer@gmail.com',
          'barber@gmail.com',
          'receptionist@gmail.com',
          'admin@gmail.com',
        ],
      },
      {}
    );
  },
};