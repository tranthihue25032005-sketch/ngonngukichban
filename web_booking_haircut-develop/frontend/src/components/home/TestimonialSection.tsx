import { tl, useLanguage } from "../../contexts/LanguageContext";

const getTestimonials = () => [
  {
    image: "/customer/img/team/1.jpg",
    name: "Xuan Dung Tran",
    role: tl("Đánh giá khách hàng", "Customer Review"),
    text: tl("Dịch vụ tuyệt vời, thợ cắt tóc rất tận tâm và chuyên nghiệp. Không gian thoải mái, kết quả luôn khiến tôi hài lòng. Chắc chắn sẽ quay lại và giới thiệu cho bạn bè.", "Fantastic service — the barbers are dedicated and professional. The space is comfortable and I'm always happy with the result. I'll definitely be back and recommend it to my friends."),
  },
  {
    image: "/customer/img/team/2.jpg",
    name: "Công Nguyễn",
    role: tl("Đánh giá khách hàng", "Customer Review"),
    text: tl("Dịch vụ tuyệt vời, thợ cắt tóc rất tận tâm và chuyên nghiệp. Không gian thoải mái, kết quả luôn khiến tôi hài lòng. Chắc chắn sẽ quay lại và giới thiệu cho bạn bè.", "Fantastic service — the barbers are dedicated and professional. The space is comfortable and I'm always happy with the result. I'll definitely be back and recommend it to my friends."),
  },
  {
    image: "/customer/img/team/3.jpg",
    name: "Hoàng Nam Lê",
    role: tl("Đánh giá khách hàng", "Customer Review"),
    text: tl("Dịch vụ tuyệt vời, thợ cắt tóc rất tận tâm và chuyên nghiệp. Không gian thoải mái, kết quả luôn khiến tôi hài lòng. Chắc chắn sẽ quay lại và giới thiệu cho bạn bè.", "Fantastic service — the barbers are dedicated and professional. The space is comfortable and I'm always happy with the result. I'll definitely be back and recommend it to my friends."),
  },
];

export default function TestimonialSection() {
  const testimonials = getTestimonials();
  return (
    <section
      className="background bg-img bg-fixed section-padding pb-0"
      style={{ backgroundImage: `url('/customer/img/slider/6.jpg')` }}
      data-overlay-dark="4"
    >
      <div className="container">
        <div className="row">
          <div className="col-md-8 offset-md-2 text-center">
            <div className="testimonials">
              <div className="testimonials-box">
                <div className="owl-carousel owl-theme">
                  {testimonials.map((item, index) => (
                    <div className="item" key={index}>
                      <span>
                        <i className="star-rating"></i>
                        <i className="star-rating"></i>
                        <i className="star-rating"></i>
                        <i className="star-rating"></i>
                        <i className="star-rating"></i>
                      </span>
                      <p>{item.text}</p>
                      <div className="info">
                        <div className="author-img">
                          <img src={item.image} alt="" />
                        </div>
                        <div className="cont">
                          <h6>{item.name}</h6>
                          <span>{item.role}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
