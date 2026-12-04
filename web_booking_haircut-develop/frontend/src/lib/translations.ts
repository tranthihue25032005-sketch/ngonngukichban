// Từ điển Việt → Anh cho các chuỗi dữ liệu (danh sách dịch vụ, bảng giá, đánh giá...)
const EN: Record<string, string> = {
  // Dịch vụ nổi bật
  "Cắt Tóc Chuẩn Form": "Signature Haircut",
  "Uốn Tạo Kiểu Xu Hướng": "Trendy Perm & Styling",
  "Nhuộm & Dưỡng Sinh": "Colour & Wellness",
  "Từ 120.000đ": "From 120,000đ",
  "Từ 349.000đ": "From 349,000đ",
  "Từ 299.000đ": "From 299,000đ",
  "45 – 60 phút": "45 – 60 min",
  "90 phút": "90 min",
  "90 – 120 phút": "90 – 120 min",
  "Tư vấn dáng đầu, đường Fade sắc nét kết hợp gội xả thư giãn & tạo kiểu sáp cao cấp.":
    "Head-shape consultation, a sharp fade, a relaxing wash and premium wax styling.",
  "Uốn Layer, Con Sâu, Side Part Hàn Quốc bằng thuốc chính hãng giữ nếp tự nhiên bền đẹp.":
    "Layer, curl and Korean side-part perms with genuine products for natural, lasting shape.",
  "Nhuộm màu thời trang tôn da kết hợp phục hồi chuyên sâu & massage cổ vai gáy.":
    "Fashion colours that flatter your skin, with deep repair treatment and a neck & shoulder massage.",
  // Bảng giá
  "Cắt Master": "Master Cut",
  "Cắt Senior": "Senior Cut",
  "Nhuộm tiêu chuẩn": "Standard Colour",
  "Nhuộm thời trang": "Fashion Colour",
  "Uốn tiêu chuẩn": "Standard Perm",
  "Uốn cao cấp": "Premium Perm",
  "Gội dưỡng sinh cổ vai gáy": "Wellness Wash & Neck-Shoulder Massage",
  "Combo Cắt + Gội dưỡng sinh": "Cut + Wellness Wash Combo",
  "Cắt chuyên sâu cùng Master Barber (60 phút)": "In-depth cut with a Master Barber (60 min)",
  "Cắt tạo form sắc nét từng chi tiết (45 phút)": "A cut shaped with sharp detail (45 min)",
  "Màu cơ bản bền đẹp, ít hư tổn (90 phút)": "Classic long-lasting colour with minimal damage (90 min)",
  "Bảng màu xu hướng cá tính (120 phút)": "A trend-setting colour palette with personality (120 min)",
  "Uốn nếp Hàn Quốc tự nhiên, dễ chăm (90 phút)": "Natural Korean-style waves, easy to maintain (90 min)",
  "Thuốc uốn cao cấp bảo vệ cấu trúc tóc (120 phút)": "Premium perm solution that protects hair structure (120 min)",
  "Thư giãn sâu, giảm căng thẳng (45 phút)": "Deep relaxation to melt away stress (45 min)",
  "Gói chăm sóc toàn diện được yêu thích (75 phút)": "Our most-loved complete care package (75 min)",
  // Đánh giá
  "Khách hàng thân thiết": "Loyal client",
  "Khách hàng doanh nhân": "Business client",
  "Khách hàng trải nghiệm AI Stylist": "AI Stylist client",
  "Thợ cắt cực kỳ tỉ mỉ, tư vấn đúng dáng mặt. Không gian ấm cúng sang trọng, mỗi lần cắt xong đều ưng ý tuyệt đối.":
    "The barber is incredibly meticulous and recommends the right style for my face. A warm, luxurious space — I'm always completely satisfied.",
  "Đặt lịch online chọn đúng thợ quen không phải chờ đợi. Đường fade sắc gọn, gội dưỡng sinh cực kỳ thư giãn.":
    "I book online, pick my usual barber and never wait. Clean, sharp fades and a wonderfully relaxing wash.",
  "Thử tính năng AI phân tích khuôn mặt xong đặt cắt luôn kiểu gợi ý — ra ngoài ai cũng khen hợp và gọn gàng hơn hẳn.":
    "I tried the AI face analysis, then booked the suggested style straight away — everyone says it suits me and looks much sharper.",
};

export function translateText(vi: string, lang: "vi" | "en"): string {
  if (lang !== "en") return vi;
  return EN[vi] ?? vi;
}
