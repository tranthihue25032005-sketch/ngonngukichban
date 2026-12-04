'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const [completedBookings] = await queryInterface.sequelize.query(`
      SELECT b.id, b.customer_id, b.barber_id, b.created_at
      FROM bookings b
      WHERE b.status = 'COMPLETED' AND b.booking_code LIKE 'VFB-%'
        AND b.id NOT IN (SELECT booking_id FROM reviews)
    `);

    const reviews = [];
    const comments = [
      'Cắt tóc rất đẹp, nhân viên nhiệt tình.',
      'Dịch vụ tuyệt vời, sẽ quay lại.',
      'Không gian thoải mái, thợ cắt kỹ lưỡng.',
      'Rất ưng ý với kiểu tóc mới.',
      'Barber chu đáo, tư vấn kiểu tóc hợp mặt.',
      'Giá cả hợp lý, chất lượng tốt.',
      'Cắt cũng được, nhưng phải chờ hơi lâu.',
      'Tuyệt vời ông mặt trời.',
      'Dịch vụ chuyên nghiệp.',
      'Mình rất thích cách phục vụ ở đây.'
    ];

    for (const b of completedBookings) {
      if (Math.random() < 0.6) { // 60% of completed bookings leave a review
        const rating = Math.random() < 0.8 ? 5 : 4; // Mostly 5 stars, some 4 stars
        const comment = comments[Math.floor(Math.random() * comments.length)];
        
        reviews.push({
          booking_id: b.id,
          customer_id: b.customer_id,
          barber_id: b.barber_id,
          barber_rating: rating,
          comment: comment,
          status: 'APPROVED',
          created_at: new Date(new Date(b.created_at).getTime() + 10 * 3600000), // review 10 hours after booking
          updated_at: new Date(new Date(b.created_at).getTime() + 10 * 3600000)
        });
      }
    }

    if (reviews.length > 0) {
      await queryInterface.bulkInsert('reviews', reviews);
      
      // Update barber average rating based on reviews
      // Simple approximation for demo
      await queryInterface.sequelize.query(`
        UPDATE barbers b
        SET total_reviews = (SELECT COUNT(*) FROM reviews r WHERE r.barber_id = b.id),
            average_rating = (SELECT COALESCE(AVG(barber_rating), 0) FROM reviews r WHERE r.barber_id = b.id)
      `);
    }

    console.log(`Inserted ${reviews.length} reviews and updated barber ratings.`);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      DELETE FROM reviews WHERE booking_id IN (
        SELECT id FROM bookings WHERE booking_code LIKE 'VFB-%'
      )
    `);
  }
};
