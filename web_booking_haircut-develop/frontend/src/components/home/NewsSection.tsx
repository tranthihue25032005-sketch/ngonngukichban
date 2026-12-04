import { Link } from "react-router-dom";
import { tl, useLanguage } from "../../contexts/LanguageContext";

const getNewsItems = () => [
  {
    id: 1,
    image: "/customer/img/slider/8.jpg",
    date: { month: tl("Th12", "Dec"), day: "29" },
    category: tl("Chăm sóc tóc", "Hair Care"),
    title: tl("Quy trình chăm sóc tóc nữ cho mọi loại tóc", "A Women's Hair Care Routine for Every Hair Type"),
  },
  {
    id: 2,
    image: "/customer/img/slider/9.jpg",
    date: { month: tl("Th12", "Dec"), day: "27" },
    category: tl("Râu", "Beard"),
    title: tl("Những sai lầm phổ biến làm hại râu của bạn", "Common Mistakes That Damage Your Beard"),
  },
  {
    id: 3,
    image: "/customer/img/slider/6.jpg",
    date: { month: tl("Th12", "Dec"), day: "25" },
    category: tl("Kiểu tóc", "Hairstyles"),
    title: tl("5 kiểu tóc nam biểu tượng mọi thời đại", "5 Iconic Men's Hairstyles of All Time"),
  },
  {
    id: 4,
    image: "/customer/img/slider/4.jpg",
    date: { month: tl("Th12", "Dec"), day: "23" },
    category: tl("Cắt tóc", "Haircuts"),
    title: tl("Bí quyết cắt tóc và tỉa ria mép?", "Secrets to Cutting Hair and Trimming a Mustache"),
  },
  {
    id: 5,
    image: "/customer/img/slider/16.jpg",
    date: { month: tl("Th12", "Dec"), day: "22" },
    category: tl("Đám cưới", "Wedding"),
    title: tl("Mẹo cạo râu chú rể hoàn hảo cho ngày cưới", "Tips for a Perfect Groom's Shave on Your Wedding Day"),
  },
  {
    id: 6,
    image: "/customer/img/slider/19.jpg",
    date: { month: tl("Th12", "Dec"), day: "20" },
    category: "Blog",
    title: tl("Cần gì để chọn được phong cách thời trang phù hợp?", "What Does It Take to Find a Fashion Style That Suits You?"),
  },
];

export default function NewsSection() {
  const { t } = useLanguage();
  const newsItems = getNewsItems();
  return (
    <section className="news section-padding">
      <div className="container">
        <div className="row">
          <div className="col-md-12">
            <div className="section-head text-center">
              <div className="section-subtitle">{t("Tin mới nhất", "Latest News")}</div>
              <div className="section-title white">{t("Tin tức & Blog", "News & Blog")}</div>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-12">
            <div className="owl-carousel owl-theme">
              {newsItems.map((item, index) => (
                <div className="item" key={index}>
                  <Link to={`/post/${item.id}`}>
                    <div className="position-re o-hidden">
                      <img src={item.image} alt="" />
                      <div className="date">
                        <span>
                          <span>{item.date.month}</span>
                          <i>{item.date.day}</i>
                        </span>
                      </div>
                    </div>
                    <div className="con">
                      <span className="category">
                        {item.category}
                      </span>
                      <h5>
                        {item.title}
                      </h5>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
