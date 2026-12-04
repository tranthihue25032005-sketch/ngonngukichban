'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const [bookings] = await queryInterface.sequelize.query(
      `SELECT b.id, b.customer_id, b.barber_id 
       FROM bookings b 
       LEFT JOIN reviews r ON b.id = r.booking_id 
       WHERE b.status = 'COMPLETED' AND r.id IS NULL;`
    );

    if (!bookings || bookings.length === 0) {
      console.log('Không có booking nào đã hoàn thành để tạo đánh giá.');
      return;
    }

    const reviewComments = [
      "Thợ cắt rất có tâm, tư vấn nhiệt tình kiểu tóc phù hợp với khuôn mặt. Sẽ quay lại ủng hộ tiệm dài dài.",
      "Dịch vụ tuyệt vời! Không gian tiệm sạch sẽ, cắt tóc rất ưng ý. Cảm ơn bạn thợ nhiều nhé.",
      "Cắt tóc đẹp, gội đầu thư giãn thoải mái. Giá cả hợp lý so với chất lượng nhận được.",
      "Mình rất thích phong cách phục vụ của tiệm. Thợ thân thiện, cắt nhanh nhưng cực kỳ cẩn thận.",
      "Lần đầu ghé tiệm nhưng rất hài lòng. Tóc uốn ra form đẹp, giữ nếp lâu. 10 điểm cho chất lượng!",
      "Thợ tay nghề cao, fade tóc rất mượt. Tiệm có gout nhạc hay, anh em nên trải nghiệm nhé.",
      "Dịch vụ tốt, thợ vui tính, cắt đúng kiểu mình yêu cầu. Rất recommend mọi người đến đây.",
      "Cắt rất kỹ và tỉ mỉ. Thợ chịu khó lắng nghe ý kiến khách hàng. Vote 5 sao!",
      "Trải nghiệm tuyệt vời. Cắt tóc xong thấy tự tin hẳn. Sẽ giới thiệu bạn bè tới tiệm.",
      "Không gian quán đẹp, cắt tóc chuyên nghiệp. Dịch vụ cạo râu và massage mặt cũng rất phê."
    ];

    const reviewsToInsert = [];

    for (let i = 0; i < bookings.length; i++) {
      const booking = bookings[i];
      // Random rating từ 4 đến 5 cho thực tế (vì đa số khách đánh giá tốt)
      const rating = Math.floor(Math.random() * 2) + 4; // 4 hoặc 5
      
      // Chọn một comment ngẫu nhiên
      const randomComment = reviewComments[Math.floor(Math.random() * reviewComments.length)];

      reviewsToInsert.push({
        booking_id: booking.id,
        customer_id: booking.customer_id,
        barber_id: booking.barber_id,
        barber_rating: rating,
        comment: randomComment,
        image_url: null,
        status: 'APPROVED',
        created_at: now,
        updated_at: now,
      });
    }

    if (reviewsToInsert.length > 0) {
      await queryInterface.bulkInsert('reviews', reviewsToInsert, {});
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('reviews', null, {});
  }
};
