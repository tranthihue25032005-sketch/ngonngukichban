'use strict';
const bcrypt = require('bcrypt');

const vietnameseNames = [
  "Nguyễn Văn An", "Trần Thị Bình", "Lê Hoàng Bách", "Phạm Minh Châu", "Hoàng Ngọc Diệp",
  "Vũ Đức Duy", "Đặng Thùy Dương", "Bùi Tấn Đạt", "Đỗ Hải Đăng", "Hồ Minh Đạo",
  "Ngô Gia Huy", "Dương Bảo Hân", "Lý Thu Hà", "Trịnh Xuân Hiếu", "Đinh Kim Hoa",
  "Đoàn Văn Hùng", "Phan Gia Khiêm", "Vương Tuấn Kiệt", "Mai Thanh Lâm", "Đào Trọng Lực",
  "Lương Quỳnh Mai", "Tô Cẩm Nhung", "Trần Phú Oai", "Lê Cẩm Phượng", "Nguyễn Quốc Quân",
  "Phạm Bích Quyên", "Hoàng Kim Sang", "Vũ Nhật Tâm", "Đặng Minh Tuấn", "Bùi Anh Tài",
  "Đỗ Thị Thu", "Hồ Bích Thủy", "Ngô Phương Uyên", "Dương Quang Vinh", "Lý Bích Vân",
  "Trịnh Khắc Việt", "Đinh Minh Xuân", "Đoàn Hải Yến", "Phan Công Bằng", "Vương Ngọc Cầm",
  "Mai Đức Cường", "Đào Bích Diễm", "Lương Thành Danh", "Tô Lan Đình", "Trần Hữu Đại",
  "Lê Ngọc Đan", "Nguyễn Thái Đoan", "Phạm Nhật Giang", "Hoàng Cẩm Giao", "Vũ Minh Giàu",
  "Đặng Thu Hoài", "Bùi Thanh Hiền", "Đỗ Thái Hòa", "Hồ Mạnh Hùng", "Ngô Khắc Hưng",
  "Dương Quốc Khánh", "Lý Kim Kiều", "Trịnh Bảo Khang", "Đinh Tuấn Khôi", "Đoàn Mỹ Linh",
  "Phan Tuấn Long", "Vương Thúy Liễu", "Mai Bích Liên", "Đào Hoàng Mạnh", "Lương Đức Minh",
  "Tô Nhật Nga", "Trần Tuyết Nhi", "Lê Thiện Ngôn", "Nguyễn Hồng Oanh", "Phạm Thanh Phong",
  "Hoàng Đình Phú", "Vũ Trọng Phương", "Đặng Minh Quang", "Bùi Anh Quốc", "Đỗ Quyên Quyên",
  "Hồ Văn Sơn", "Ngô Thái Sang", "Dương Tấn Sang", "Lý Kim Tuyến", "Trịnh Bích Tuyền",
  "Đinh Thành Thái", "Đoàn Hữu Tiến", "Phan Bích Trâm", "Vương Ngọc Trinh", "Mai Kim Út",
  "Đào Quốc Uy", "Lương Thành Vũ", "Tô Bích Vi", "Trần Hoàng Xuân", "Lê Bích Xuyên",
  "Nguyễn Yến Yến", "Phạm Yên Bình", "Hoàng An Bình", "Vũ Bảo Bình", "Đặng Thái Bình",
  "Bùi Thanh Bình", "Đỗ Tấn Bình", "Hồ Khắc Cường", "Ngô Tấn Dũng", "Dương Khắc Đạt",
  "Lý Bích Đào", "Trịnh Kim Đan", "Đinh Quốc Đoạt", "Đoàn Tấn Gia", "Phan Khắc Giàu"
];

const removeVietnameseTones = (str) => {
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g,"a"); 
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g,"e"); 
  str = str.replace(/ì|í|ị|ỉ|ĩ/g,"i"); 
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g,"o"); 
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g,"u"); 
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g,"y"); 
  str = str.replace(/đ/g,"d");
  str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
  str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
  str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
  str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
  str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
  str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
  str = str.replace(/Đ/g, "D");
  return str;
};

const generatePhone = () => {
  const prefixes = ['032', '033', '034', '035', '036', '037', '038', '039', '096', '097', '098', '086', '090', '093', '089', '091', '094', '088'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
  return prefix + suffix;
};

const randomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Update Receptionist
    await queryInterface.sequelize.query(`
      UPDATE users 
      SET full_name = 'Phạm Thị Lan'
      WHERE email = 'receptionist@gmail.com'
    `);

    // 2. Count existing customers
    const [results, metadata] = await queryInterface.sequelize.query(`
      SELECT count(id) AS count FROM users WHERE role = 'CUSTOMER';
    `);
    const currentCustomers = parseInt(results[0].count);
    const targetCustomers = 100;
    
    if (currentCustomers < targetCustomers) {
      const needed = targetCustomers - currentCustomers;
      const passwordHash = await bcrypt.hash('123456', 10);
      const now = new Date();
      const newCustomers = [];

      // Avoid duplicate emails
      const [existingEmailsResults] = await queryInterface.sequelize.query(`
        SELECT email FROM users;
      `);
      const existingEmails = new Set(existingEmailsResults.map(r => r.email));

      for (let i = 0; i < needed; i++) {
        const nameIndex = i % vietnameseNames.length; // Ensure we don't go out of bounds
        const name = vietnameseNames[nameIndex];
        const baseEmail = removeVietnameseTones(name).toLowerCase().replace(/\s/g, '') + '@gmail.com';
        let email = baseEmail;
        let counter = 1;
        while (existingEmails.has(email)) {
          email = baseEmail.replace('@gmail.com', `${counter}@gmail.com`);
          counter++;
        }
        existingEmails.add(email);

        const gender = Math.random() > 0.5 ? 'MALE' : 'FEMALE';
        const phone = generatePhone();
        const dob = randomDate(new Date(1980, 0, 1), new Date(2005, 0, 1));

        newCustomers.push({
          email: email,
          password_hash: passwordHash,
          full_name: name,
          phone: phone,
          avatar_url: null,
          gender: gender,
          date_of_birth: dob,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          created_at: now,
          updated_at: now,
        });
      }

      await queryInterface.bulkInsert('users', newCustomers);
      console.log(`Inserted ${needed} new customers.`);
    } else {
      console.log(`Already have ${currentCustomers} customers. Skipping insert.`);
    }
  },

  async down(queryInterface, Sequelize) {
    // Cannot accurately rollback randomly generated emails without a specific identifier
    // Will just rollback the receptionist name
    await queryInterface.sequelize.query(`
      UPDATE users 
      SET full_name = 'Demo Receptionist'
      WHERE email = 'receptionist@gmail.com'
    `);
  }
};
