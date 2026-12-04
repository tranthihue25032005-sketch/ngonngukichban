import { useParams, Link } from "react-router-dom";
import { useLanguage } from "../../contexts/LanguageContext";

const buildBlogPosts = (t: (vi: string, en: string) => string) => [
  {
    id: 1,
    image: "/customer/img/slider/8.jpg",
    date: t("29 Th12 2026", "Dec 29, 2026"),
    category: t("Chăm sóc tóc", "Hair care"),
    title: t("Quy trình chăm sóc tóc nữ cho mọi loại tóc", "A women's hair care routine for every hair type"),
    author: "Andreas Brown",
    content: [
      {
        type: "text",
        text: t("Chăm sóc tóc đúng cách giúp tóc khỏe mạnh và dễ tạo kiểu hơn. Mỗi loại tóc cần quy trình riêng — từ gội, dưỡng đến sấy và tạo kiểu hàng ngày.", "The right care keeps your hair healthy and easier to style. Every hair type needs its own routine, from washing and conditioning to blow-drying and everyday styling.")
      },
      {
        type: "text",
        text: t("Hãy chọn sản phẩm phù hợp loại tóc và tránh tạo kiểu quá nhiều bằng nhiệt. Ghé tiệm định kỳ để được tư vấn và chăm sóc chuyên sâu.", "Choose products that suit your hair type and go easy on heat styling. Visit the salon regularly for expert advice and deep-care treatments.")
      },
      {
        type: "quote",
        text: t("Phong cách bắt đầu từ mái tóc gọn gàng và được chăm sóc đúng cách.", "Great style starts with well-groomed, properly cared-for hair."),
        author: "Ropert Martin"
      },
      {
        type: "images",
        images: ["/customer/img/news/post1.jpg", "/customer/img/news/post2.jpg"]
      },
      {
        type: "text",
        text: t("Kết hợp cắt tóc định kỳ với chăm sóc tại nhà sẽ giúp bạn luôn tự tin với diện mạo của mình. Đội ngũ Perukar sẵn sàng tư vấn miễn phí.", "Pairing regular haircuts with at-home care will keep you feeling confident in your look. The Perukar team is happy to offer free advice.")
      }
    ]
  },
  {
    id: 2,
    image: "/customer/img/slider/9.jpg",
    date: t("27 Th12 2026", "Dec 27, 2026"),
    category: t("Râu", "Beard"),
    title: t("Những sai lầm phổ biến làm hại râu của bạn", "Common mistakes that damage your beard"),
    author: "John Smith",
    content: [
      {
        type: "text",
        text: t("Nhiều người mắc sai lầm khi chăm sóc râu mà không biết. Việc cạo râu sai cách có thể gây kích ứng da và làm râu mọc ngược.", "Many men make beard-care mistakes without realizing it. Shaving the wrong way can irritate your skin and cause ingrown hairs.")
      },
      {
        type: "text",
        text: t("Hãy luôn sử dụng kem cạo râu chất lượng và cạo theo hướng mọc của râu. Đừng quên dưỡng ẩm sau khi cạo để da mềm mại.", "Always use a quality shaving cream and shave in the direction of hair growth. Don't forget to moisturize afterward to keep your skin soft and smooth.")
      },
      {
        type: "quote",
        text: t("Râu đẹp không chỉ cần để dài mà còn cần được chăm sóc đúng cách.", "A great beard takes more than length. It takes proper care."),
        author: "Barber Master"
      },
      {
        type: "text",
        text: t("Đến với Perukar, bạn sẽ được tư vấn phong cách râu phù hợp với khuôn mặt và cá tính của mình.", "At Perukar, you'll get beard style advice tailored to your face shape and personality.")
      }
    ]
  },
  {
    id: 3,
    image: "/customer/img/slider/6.jpg",
    date: t("25 Th12 2026", "Dec 25, 2026"),
    category: t("Kiểu tóc", "Hairstyles"),
    title: t("5 kiểu tóc nam biểu tượng mọi thời đại", "5 timeless iconic men's hairstyles"),
    author: "David Lee",
    content: [
      {
        type: "text",
        text: t("Từ những năm 1950 đến nay, có nhiều kiểu tóc nam đã trở thành biểu tượng. Dưới đây là 5 kiểu tóc kinh điển bạn nên thử.", "Since the 1950s, many men's hairstyles have become true icons. Here are 5 classic cuts you should try.")
      },
      {
        type: "text",
        text: t("1. Quiff - Kiểu tóc đỉnh cao, thanh lịch. 2. Slicked Back - Vuốt ngược cổ điển. 3. Undercut - Cắt ngắn hai bên. 4. Pompadour - Tóc bồng lên phía trước. 5. Fade - Chuyển độ dài mượt mà.", "1. Quiff - a polished, elegant statement style. 2. Slicked Back - the classic swept-back look. 3. Undercut - short on the sides. 4. Pompadour - voluminous height at the front. 5. Fade - a smooth, seamless blend between lengths.")
      },
      {
        type: "quote",
        text: t("Kiểu tóc phù hợp có thể thay đổi hoàn toàn diện mạo của bạn.", "The right hairstyle can completely transform your look."),
        author: "Style Expert"
      },
      {
        type: "text",
        text: t("Hãy ghé Perukar để được tư vấn kiểu tóc phù hợp nhất với bạn.", "Drop by Perukar and we'll help you find the hairstyle that suits you best.")
      }
    ]
  },
  {
    id: 4,
    image: "/customer/img/slider/4.jpg",
    date: t("23 Th12 2026", "Dec 23, 2026"),
    category: t("Cắt tóc", "Haircuts"),
    title: t("Bí quyết cắt tóc và tỉa ria mép?", "Secrets to a great haircut and a well-trimmed mustache"),
    author: "Mike Chen",
    content: [
      {
        type: "text",
        text: t("Cắt tóc và tỉa ria mép là nghệ thuật đòi hỏi sự tỉ mỉ và kinh nghiệm. Nhiều người tự cắt tại nhà nhưng kết quả không như mong đợi.", "Cutting hair and trimming a mustache is an art that takes precision and experience. Many people try it at home, but the results often fall short of expectations.")
      },
      {
        type: "text",
        text: t(" Bí quyết của thợ cắt tóc chuyên nghiệp: sử dụng kéo sắc, cắt theo từng lớp mỏng, và luôn để dài hơn mong muốn một chút để có thể chỉnh sửa.", " A pro barber's secrets: use sharp scissors, cut in thin layers, and always leave it a little longer than you want so you can fine-tune it.")
      },
      {
        type: "quote",
        text: t("Một mái tóc đẹp là nền tảng của phong cách nam tính.", "A great haircut is the foundation of a masculine style."),
        author: "Master Barber"
      },
      {
        type: "text",
        text: t("Đội ngũ Perukar với hơn 10 năm kinh nghiệm sẽ mang đến cho bạn kiểu tóc hoàn hảo nhất.", "With over 10 years of experience, the Perukar team will give you the perfect cut.")
      }
    ]
  },
  {
    id: 5,
    image: "/customer/img/slider/16.jpg",
    date: t("22 Th12 2026", "Dec 22, 2026"),
    category: t("Đám cưới", "Weddings"),
    title: t("Mẹo cạo râu chú rể hoàn hảo cho ngày cưới", "Groom's shaving tips for a flawless wedding day"),
    author: "Wedding Pro",
    content: [
      {
        type: "text",
        text: t("Ngày cưới là ngày quan trọng nhất, bạn cần phải thật hoàn hảo. Một khuôn mặt sạch râu, gọn gàng sẽ giúp bạn tự tin hơn trong ngày trọng đại.", "Your wedding is one of the most important days of your life, and you want to look your absolute best. A clean, well-groomed face will boost your confidence on the big day.")
      },
      {
        type: "text",
        text: t("Hãy đến tiệm cắt tóc ít nhất 1 tuần trước ngày cưới để thử kiểu tóc mới. Ngày cưới, hãy đến sớm để được cạo râu và cắt tóc lại lần cuối.", "Visit the barber at least a week before the wedding to try out your new style. On the day itself, come in early for a final shave and trim.")
      },
      {
        type: "quote",
        text: t("Hãy để ngày cưới của bạn trở nên hoàn hảo từ những chi tiết nhỏ nhất.", "Make your wedding day perfect down to the smallest detail."),
        author: "Wedding Planner"
      },
      {
        type: "text",
        text: t("Perukar cung cấp gói dịch vụ cưới đặc biệt với ưu đãi hấp dẫn cho các cặp đôi.", "Perukar offers special wedding packages with attractive deals for couples.")
      }
    ]
  },
  {
    id: 6,
    image: "/customer/img/slider/19.jpg",
    date: t("20 Th12 2026", "Dec 20, 2026"),
    category: t("Blog", "Blog"),
    title: t("Cần gì để chọn được phong cách thời trang phù hợp?", "What does it take to find a fashion style that suits you?"),
    author: "Fashion Guru",
    content: [
      {
        type: "text",
        text: t("Phong cách thời trang phù hợp không chỉ dựa vào xu hướng mà còn phụ thuộc vào nhiều yếu tố khác như hình dáng cơ thể, màu da, tính cách.", "The right fashion style isn't just about trends. It also depends on factors like your body shape, skin tone, and personality.")
      },
      {
        type: "text",
        text: t("Đầu tiên, hãy xác định hình dáng cơ thể của bạn. Tiếp theo, chọn màu sắc phù hợp với tone da. Cuối cùng, đừng quên yếu tố thoải mái và tự tin.", "First, identify your body shape. Next, choose colors that flatter your skin tone. Finally, don't forget comfort and confidence.")
      },
      {
        type: "quote",
        text: t("Thời trang không chỉ là quần áo, đó là cách bạn thể hiện bản thân.", "Fashion isn't just clothing. It's how you express who you are."),
        author: "Fashion Icon"
      },
      {
        type: "text",
        text: t("Perukar không chỉ giúp bạn về tóc tai mà còn tư vấn phong cách toàn diện.", "Perukar doesn't stop at hair. We also offer complete style guidance.")
      }
    ]
  }
];

export default function PostDetailPage() {
  const { id } = useParams();
  const { t } = useLanguage();
  const blogPosts = buildBlogPosts(t);
  const post = blogPosts.find((p) => p.id === parseInt(id || "0"));

  if (!post) {
    return (
      <div className="container" style={{ padding: "100px 0", textAlign: "center" }}>
        <h1>{t("Bài viết không tồn tại", "Post not found")}</h1>
        <Link to="/" className="button-4 mt-4">
          <span>{t("Quay về trang chủ", "Back to home")}</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      <section className="banner-header valign bg-img bg-fixed" style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url('${post.image}')`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-md-8 text-center caption mt-60">
              <h2>{post.title}</h2>
              <div className="post">
                <div className="author">
                  <img src="/customer/img/team/3.jpg" alt="" className="avatar" />
                  <span>{post.author}</span>
                </div>
                <div className="date-comment">
                  <i className="ti-calendar"></i> {post.date}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container">
          <div className="row">
            <div className="col-md-12">
              <img src={post.image} className="mb-30" alt="" />
              <h3>{post.title}</h3>
              {post.content.map((block, index) => {
                if (block.type === "text") {
                  return <p key={index}>{block.text}</p>;
                }
                if (block.type === "quote") {
                  return (
                    <blockquote key={index}>
                      <p>"{block.text}"</p>
                      <cite>{block.author}</cite>
                    </blockquote>
                  );
                }
                if (block.type === "images") {
                  return (
                    <div className="row" key={index}>
                      {(block.images || []).map((img, imgIndex) => (
                        <div className="col-md-6" key={imgIndex}>
                          <img src={img} className="mb-30" alt="" />
                        </div>
                      ))}
                    </div>
                  );
                }
                return null;
              })}
            </div>
          </div>

          <div className="post-comment-section">
            <div className="row">
              <div className="col-md-6">
                <div className="news-post-comment-wrap">
                  <div className="post-user-comment">
                    <img src="/customer/img/team/5.jpg" alt="" />
                  </div>
                  <div className="post-user-content">
                    <h3>
                      Emma Emily<span> {t("30 Th12 2026", "Dec 30, 2026")}</span>
                    </h3>
                    <p>{t("Bài viết rất hữu ích! Tôi đã áp dụng và thấy tóc mềm mượt hơn rõ rệt.", "Such a helpful article! I tried the tips and my hair is noticeably softer and smoother.")}</p>
                    <a className="post-repay" href="#">
                      {t("Trả lời", "Reply")}<i className="ti-back-left"></i>
                    </a>
                  </div>
                </div>
              </div>

              <div className="col-md-5 offset-md-1 mb-30">
                <h3 className="mb-30">{t("Để lại bình luận", "Leave a comment")}</h3>
                <form method="post" className="row">
                  <div className="col-md-6">
                    <input type="text" name="name" id="name" placeholder={t("Họ tên *", "Full name *")} required />
                  </div>
                  <div className="col-md-6">
                    <input type="email" name="email" id="email" placeholder="Email *" required />
                  </div>
                  <div className="col-md-12">
                    <textarea
                      name="message"
                      id="message"
                      cols={40}
                      rows={4}
                      placeholder={t("Bình luận *", "Comment *")}
                      required
                    ></textarea>
                  </div>
                  <div className="col-md-12">
                    <button className="button-4" type="submit">
                      <span>{t("Gửi bình luận", "Post comment")}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
