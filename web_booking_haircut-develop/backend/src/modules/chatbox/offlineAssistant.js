import { Service, Barber, Employee, User, Voucher } from "../../../models/index.js";

// Bỏ dấu tiếng Việt để nhận diện chính xác cả khi khách gõ có dấu lẫn không dấu
function normalizeVN(str = "") {
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

function formatVND(val) {
  return `**${Number(val || 0).toLocaleString("vi-VN")} VND**`;
}

function getTodayVN() {
  const nowStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const [y, m, d] = nowStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toISODate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

function extractTargetDate(normText) {
  const today = getTodayVN();

  // Kiểm tra định dạng YYYY-MM-DD
  const isoMatch = normText.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return {
      iso: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      label: `ngày ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`,
      explicit: true,
    };
  }

  // Kiểm tra định dạng DD/MM(/YYYY) hoặc DD-MM(-YYYY)
  const dmMatch = normText.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](20\d{2}))?\b/);
  if (dmMatch) {
    const d = Number(dmMatch[1]);
    const m = Number(dmMatch[2]);
    const y = dmMatch[3] ? Number(dmMatch[3]) : today.getFullYear();
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      return { iso, label: `ngày ${formatDisplayDate(iso)}`, explicit: true };
    }
  }

  if (/\b(ngay mot|ngay kia|2 ngay nua)\b/.test(normText)) {
    const target = new Date(today);
    target.setDate(today.getDate() + 2);
    const iso = toISODate(target);
    return { iso, label: `ngày mốt (${formatDisplayDate(iso)})`, explicit: true };
  }

  if (/\b(ngay mai|sang mai|chieu mai|toi mai|trua mai|\bmai\b)\b/.test(normText)) {
    const target = new Date(today);
    target.setDate(today.getDate() + 1);
    const iso = toISODate(target);
    return { iso, label: `ngày mai (${formatDisplayDate(iso)})`, explicit: true };
  }

  if (/\b(hom nay|chieu nay|toi nay|sang nay|trua nay|bay gio|\bnay\b)\b/.test(normText)) {
    const iso = toISODate(today);
    return { iso, label: `hôm nay (${formatDisplayDate(iso)})`, explicit: true };
  }

  const iso = toISODate(today);
  return { iso, label: `hôm nay (${formatDisplayDate(iso)})`, explicit: false };
}

async function fetchLocalAvailableSlots({ date, duration = 30, barberId = null }) {
  try {
    const port = process.env.PORT || 3000;
    const params = new URLSearchParams({ date, duration: String(duration) });
    if (barberId) params.set("barberId", String(barberId));
    const res = await fetch(`http://127.0.0.1:${port}/api/bookings/available-slots?${params.toString()}`);
    const data = await res.json();
    if (data?.success && Array.isArray(data?.data?.availableSlots)) {
      return data.data.availableSlots.filter((s) => s.isAvailable).map((s) => s.startTime);
    }
  } catch (err) {
    console.error("[OfflineAssistant] Lỗi tra cứu slot nội bộ:", err.message);
  }
  return [];
}

export async function answerOfflineWithDatabase(message, history = [], lang = "vi") {
  const norm = normalizeVN(message);
  const lastBotMsg = [...(history || [])].reverse().find((m) => m.role === "model")?.content || "";
  const normLastBot = normalizeVN(lastBotMsg);

  const [services, barbers, vouchers] = await Promise.all([
    Service.findAll({ where: { status: "ACTIVE" }, order: [["id", "ASC"]] }).catch(() => []),
    Barber.findAll({
      include: [
        {
          model: Employee,
          as: "employee",
          include: [{ model: User, as: "user", attributes: ["fullName"] }],
        },
      ],
      order: [["id", "ASC"]],
    }).catch(() => []),
    Voucher.findAll({ where: { status: "ACTIVE" }, order: [["id", "ASC"]] }).catch(() => []),
  ]);

  if (lang === "en") {
    return answerOfflineEnglish({ norm, normLastBot, services, barbers, vouchers });
  }

  const dateInfo = extractTargetDate(norm);

  // Kiểm tra khách có hỏi đích danh thợ nào không
  const matchedBarber = barbers.find((b) => {
    const fullName = b.employee?.user?.fullName || "";
    const normName = normalizeVN(fullName);
    if (!normName) return false;
    if (norm.includes(normName)) return true;
    const parts = normName.split(" ").filter((w) => w.length >= 3);
    return parts.some((part) => new RegExp(`\\b${part}\\b`).test(norm));
  });

  // 1. Hỏi về khung giờ trống / lịch rảnh / đặt lịch ngày cụ thể
  const isAskingSchedule =
    /\b(gio trong|lich trong|con trong|con cho|con lich|khung gio|gio ranh|lich ranh|ranh khong|co lich|dat lich|book lich|xem lich|kiem tra lich)\b/.test(norm) ||
    (dateInfo.explicit && /\b(gio|lich|cat|ranh|trong|dat)\b/.test(norm)) ||
    (dateInfo.explicit && /\b(lich trong|gio trong|ngay nao)\b/.test(normLastBot));

  if (isAskingSchedule) {
    const slots = await fetchLocalAvailableSlots({
      date: dateInfo.iso,
      duration: 30,
      barberId: matchedBarber?.id || null,
    });

    const barberTitle = matchedBarber
      ? ` của barber **${matchedBarber.employee?.user?.fullName}**`
      : "";

    if (slots.length === 0) {
      // Nếu hôm nay đã hết giờ (buổi tối muộn), tự động gợi ý luôn lịch ngày mai!
      const tomorrow = getTodayVN();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowIso = toISODate(tomorrow);
      if (dateInfo.iso !== tomorrowIso) {
        const tomorrowSlots = await fetchLocalAvailableSlots({
          date: tomorrowIso,
          duration: 30,
          barberId: matchedBarber?.id || null,
        });
        if (tomorrowSlots.length > 0) {
          const preview = tomorrowSlots.slice(0, 10).join(", ");
          return `Hiện tại các khung giờ${barberTitle} trong **${dateInfo.label}** đã kín hoặc đã qua giờ nhận khách.\n\nTuy nhiên vào **ngày mai (${formatDisplayDate(tomorrowIso)})** tiệm đang còn trống nhiều khung giờ đẹp như: **${preview}**${tomorrowSlots.length > 10 ? "..." : ""}.\n\nBạn bấm vào nút bên dưới để giữ chỗ ngay nhé!\n\n[Đặt lịch ngay](/booking)`;
        }
      }
      return `Hiện tại${barberTitle} trong **${dateInfo.label}** chưa còn khung giờ trống phù hợp. Bạn có thể chọn ngày khác hoặc xem chi tiết trên trang đặt lịch nhé!\n\n[Đặt lịch ngay](/booking)`;
    }

    const morning = slots.filter((t) => t < "12:00");
    const afternoon = slots.filter((t) => t >= "12:00" && t < "17:30");
    const evening = slots.filter((t) => t >= "17:30");

    const lines = [`Dạ trong **${dateInfo.label}**${barberTitle}, **Vintage Fade Barber** hiện đang còn trống **${slots.length} khung giờ**:`];
    if (morning.length > 0) lines.push(`- **Buổi sáng:** ${morning.join(", ")}`);
    if (afternoon.length > 0) lines.push(`- **Buổi chiều:** ${afternoon.join(", ")}`);
    if (evening.length > 0) lines.push(`- **Buổi tối:** ${evening.join(", ")}`);
    const cutService = services.find((s) => normalizeVN(s.name).includes("cat toc nam"));
    const cutInfo = cutService
      ? `${formatVND(cutService.price)} (${cutService.duration_minutes} phút)`
      : "**120.000 VND**";
    lines.push(`\nGiá dịch vụ **Cắt tóc nam** tiêu chuẩn là ${cutInfo}. Bạn nhấn vào nút dưới đây để chọn thợ và giữ chỗ ngay nhé!\n\n[Đặt lịch ngay](/booking)`);
    return lines.join("\n");
  }

  // 2. Tư vấn kiểu tóc theo dáng khuôn mặt hoặc tên kiểu tóc
  const isAskingHairAdvice =
    /\b(tu van|kieu toc|hop voi|mat tron|mat vuong|mat dai|mat gay|mat trai xoan|mat kim cuong|tran cao|tran do|toc mong|toc xoan|side part|undercut|mullet|french crop|ivy league|layer|mohican|pompadour|buzz cut|quiff)\b/.test(norm) ||
    (/\b(tron|vuong|dai|trai xoan|kim cuong)\b/.test(norm) && normLastBot.includes("khuon mat"));

  if (isAskingHairAdvice) {
    const cutService = services.find((s) => normalizeVN(s.name).includes("cat toc nam"));
    const permService = services.find((s) => normalizeVN(s.name).includes("uon tieu chuan"));
    const downPerm = services.find((s) => normalizeVN(s.name).includes("ep side"));
    const cutPrice = cutService ? formatVND(cutService.price) : "**120.000 VND**";
    const permPrice = permService ? formatVND(permService.price) : "**350.000 VND**";
    const downPermPrice = downPerm ? formatVND(downPerm.price) : "**150.000 VND**";

    if (/\b(mat tron|tron|map|bau binh)\b/.test(norm)) {
      return `Với **khuôn mặt tròn**, bạn nên ưu tiên các kiểu tóc vuốt dựng hoặc rẽ ngôi tạo độ phồng đỉnh đầu và fade gọn 2 bên để khuôn mặt trông thon gọn, góc cạnh hơn:\n\n- **Side Part 7/3 vuốt phồng:** Lịch lãm, kéo dài tỷ lệ gương mặt cực tốt.\n- **Textured Quiff / Pompadour:** Mái dựng gọn gàng, nam tính.\n- **Ivy League:** Ngắn gọn, hiện đại, rất dễ chăm sóc.\n\n💡 **Gói dịch vụ gợi ý:** **Cắt tóc nam** (${cutPrice}) kết hợp **Ép side** (${downPermPrice}) để 2 bên mai ôm sát gọn gàng.\n\n[Đặt lịch ngay](/booking)`;
    }
    if (/\b(mat vuong|vuong|goc canh|xuong ham)\b/.test(norm)) {
      return `**Khuôn mặt vuông** rất nam tính! Bạn có thể chọn làm mềm đường nét hoặc tôn trọn vẻ góc cạnh:\n\n- **Side Part rẽ ngôi mềm / Layer uốn nhẹ:** Làm hài hòa phần xương hàm, trẻ trung.\n- **Buzz Cut Fade / Crew Cut:** Cực kỳ khỏe khoắn, chuẩn quý ông hiện đại.\n- **French Crop:** Hai bên fade cao sắc nét, mái ngắn tạo texture.\n\n💡 **Gói dịch vụ gợi ý:** **Cắt tóc nam** (${cutPrice}) hoặc kết hợp **Uốn tiêu chuẩn** (${permPrice}) tạo độ bồng tự nhiên.\n\n[Đặt lịch ngay](/booking)`;
    }
    if (/\b(mat dai|mat gay|dai|gay|tran cao|chu m)\b/.test(norm)) {
      return `Với **khuôn mặt dài / gầy hoặc trán cao**, bí quyết là chọn kiểu có mái che nhẹ phần trán và giữ độ dày vừa phải hai bên:\n\n- **Layer mái / Side Part rủ (6/4 hoặc 7/3):** Che khuyết điểm trán cao, cân đối chiều dài mặt.\n- **Textured French Crop xoăn:** Mái ngang trẻ trung, tạo cảm giác tóc dày dặn hơn.\n- **Curly Mullet Fade:** Cá tính, tạo độ phồng hài hòa.\n\n💡 **Gói dịch vụ gợi ý:** **Cắt tóc nam** (${cutPrice}) kết hợp **Uốn tiêu chuẩn** (${permPrice}) giúp tóc phồng dày giữ nếp cả ngày.\n\n[Đặt lịch ngay](/booking)`;
    }
    if (/\b(trai xoan|kim cuong|oval)\b/.test(norm)) {
      return `Bạn sở hữu **dáng mặt rất cân đối**, hầu hết các kiểu tóc thịnh hành đều hợp:\n\n- **Classic Side Part / Ivy League:** Sang trọng, lịch thiệp.\n- **Textured Quiff / Undercut:** Trẻ trung, năng động.\n- **Mullet Layer / Uốn xoăn xu hướng:** Nổi bật, thời thượng.\n\nDịch vụ **Cắt tóc nam** tại tiệm có giá ${cutPrice}. Bạn có thể ghé tiệm để các Senior/Master Barber tư vấn trực tiếp nhé!\n\n[Đặt lịch ngay](/booking)`;
    }

    return `Dạ **Vintage Fade Barber** rất sẵn lòng tư vấn kiểu tóc chuẩn form cho bạn! Gợi ý nhanh theo từng dáng khuôn mặt:\n\n- **Mặt tròn:** Hợp *Side Part 7/3 phồng, Textured Quiff, Ivy League* (giúp mặt thon dài hơn).\n- **Mặt vuông:** Hợp *French Crop, Buzz Cut Fade, Side Part uốn nhẹ*.\n- **Mặt dài / Trán cao:** Hợp *Layer mái rủ, Side Part 6/4, Crop uốn texture*.\n- **Mặt trái xoan:** Phù hợp mọi kiểu từ *Undercut, Pompadour* đến *Ivy League*.\n\nDịch vụ **Cắt tóc nam** có giá ${cutPrice} (kết hợp **Ép side** ${downPermPrice} hoặc **Uốn tiêu chuẩn** ${permPrice}). Khuôn mặt hoặc chất tóc của bạn thuộc nhóm nào để mình tư vấn kỹ hơn nhé?\n\n[Đặt lịch ngay](/booking)`;
  }

  // 3. Hỏi về Đội ngũ Thợ cắt tóc / Barber
  if (/\b(tho cat|barber|doi ngu|ai cat|tay nghe|stylist|master|senior)\b/.test(norm) || matchedBarber) {
    if (barbers.length > 0) {
      if (matchedBarber) {
        const bName = matchedBarber.employee?.user?.fullName || "Barber";
        return `Barber **${bName}** hiện là **${matchedBarber.level} Barber** tại Vintage Fade Barber (Đánh giá: **${matchedBarber.averageRating}⭐**).\n- **Thế mạnh:** ${matchedBarber.description}\n\nBạn có thể hỏi mình *"Ngày mai ${bName} còn giờ trống không?"* hoặc bấm nút bên dưới để chọn đích danh **${bName}** nhé!\n\n[Đặt lịch ngay](/booking)`;
      }
      const barberList = barbers
        .map((b) => {
          const name = b.employee?.user?.fullName || `Barber #${b.id}`;
          return `- **${name}** (*${b.level} Barber* – **${b.averageRating}⭐**): ${b.description}`;
        })
        .join("\n");
      return `Đội ngũ thợ cắt tóc chuyên nghiệp tại **Vintage Fade Barber** gồm có:\n\n${barberList}\n\nTất cả các thợ đều có nhiều năm kinh nghiệm tạo kiểu chuẩn form. Bạn muốn đặt lịch với Barber nào ạ?\n\n[Đặt lịch ngay](/booking)`;
    }
  }

  // 4. Hỏi về Khuyến mãi / Voucher / Mã giảm giá
  if (/\b(voucher|khuyen mai|giam gia|ma giam|uu dai|sale)\b/.test(norm)) {
    if (vouchers.length > 0) {
      const vLines = vouchers.map((v) => {
        const discountStr =
          v.discountType === "PERCENT"
            ? `Giảm **${v.discountValue}%**${v.maxDiscountAmount ? ` (tối đa ${formatVND(v.maxDiscountAmount)})` : ""}`
            : `Giảm trực tiếp ${formatVND(v.discountValue)}`;
        const minStr = Number(v.minOrderAmount) > 0 ? ` cho đơn từ ${formatVND(v.minOrderAmount)}` : " cho mọi đơn hàng";
        return `- Mã \`${v.code}\`: ${discountStr}${minStr}.`;
      });
      return `Hiện tại **Vintage Fade Barber** đang có các mã ưu đãi hấp dẫn dành cho khách đặt lịch:\n\n${vLines.join("\n")}\n\nBạn chỉ cần nhập mã ở bước xác nhận đặt lịch để được trừ tiền ngay nhé!\n\n[Đặt lịch ngay](/booking)`;
    }
    return `Hiện tại tiệm thường xuyên cập nhật ưu đãi trực tiếp ở bước thanh toán đặt lịch. Bạn bấm vào trang đặt lịch để kiểm tra các voucher khả dụng nhé!\n\n[Đặt lịch ngay](/booking)`;
  }

  // 5. Hỏi về Giá cả / Dịch vụ cụ thể hoặc toàn bộ Bảng giá
  const serviceKeywords = [
    { regex: /\b(cat tre em|tre em|be trai)\b/, match: "tre em" },
    { regex: /\b(cat toc|cat nam|hoi gia cat|gia cat)\b/, match: "cat toc" },
    { regex: /\b(uon)\b/, match: "uon" },
    { regex: /\b(nhuom|phu bac)\b/, match: "nhuom" },
    { regex: /\b(tay toc|\btay\b)\b/, match: "tay" },
    { regex: /\b(ep side)\b/, match: "ep side" },
    { regex: /\b(goi|co vai gay|massage)\b/, match: "goi" },
    { regex: /\b(ray tai)\b/, match: "ray tai" },
    { regex: /\b(da mat|cham soc da|spa)\b/, match: "da mat" },
    { regex: /\b(duong toc|phuc hoi|lipid)\b/, match: "phuc hoi" },
  ];

  const matchedSpecificKeys = serviceKeywords.filter((k) => k.regex.test(norm)).map((k) => k.match);
  if (matchedSpecificKeys.length > 0 && services.length > 0) {
    const matchedServices = services.filter((s) => {
      const sNorm = normalizeVN(s.name);
      return matchedSpecificKeys.some((mk) => sNorm.includes(mk));
    });
    if (matchedServices.length > 0) {
      const list = matchedServices
        .map(
          (s) =>
            `- **${s.name}**: ${formatVND(s.price)} (*${s.duration_minutes} phút*)${s.description ? ` – ${s.description}` : ""}`
        )
        .join("\n");
      return `Dạ thông tin chi tiết và mức giá dịch vụ bạn đang quan tâm tại **Vintage Fade Barber**:\n\n${list}\n\nBạn có muốn kiểm tra giờ trống hôm nay hoặc đặt lịch trước không ạ?\n\n[Đặt lịch ngay](/booking)`;
    }
  }

  if (/\b(bang gia|gia ca|bao nhieu tien|gia bao nhieu|dich vu|menu|cac goi)\b/.test(norm) && services.length > 0) {
    const list = services
      .map((s) => `- **${s.name}**: ${formatVND(s.price)} (*${s.duration_minutes} phút*)`)
      .join("\n");
    return `Dạ dưới đây là **Bảng giá các dịch vụ đang phục vụ** tại **Vintage Fade Barber**:\n\n${list}\n\nBạn có thể kết hợp nhiều dịch vụ trong cùng 1 lần đặt hẹn để không phải chờ đợi nhé!\n\n[Đặt lịch ngay](/booking)`;
  }

  // 6. Giờ mở cửa / Địa chỉ / Liên hệ / Thanh toán / Đặt cọc / Hủy lịch
  if (/\b(gio mo cua|mo cua|dong cua|may gio|thoi gian lam viec|cuoi tuan|chu nhat|dia chi|o dau|chi nhanh|so dien thoai|hotline|lien he)\b/.test(norm)) {
    return `Thông tin hoạt động của **Vintage Fade Barber**:\n\n- **Giờ mở cửa:** **08:00 – 20:00** tất cả các ngày trong tuần (kể cả Thứ 7, Chủ Nhật & ngày lễ).\n- **Địa chỉ:** **123 Đường Cầu Giấy, Quận Cầu Giấy, Hà Nội**.\n- **Lưu ý:** Bạn nên đặt lịch trước trên website (hỗ trợ đặt trước tới 14 ngày) để giữ đúng khung giờ và thợ yêu thích mà không phải chờ đợi!\n\n[Đặt lịch ngay](/booking)`;
  }

  if (/\b(thanh toan|chuyen khoan|zalopay|vnpay|tien mat|dat coc|\bcoc\b|vi dien tu|hoan tien|huy lich|doi lich|doi gio)\b/.test(norm)) {
    return `Chính sách **Thanh toán, Đặt cọc & Đổi/Hủy lịch** tại **Vintage Fade Barber**:\n\n- **Phương thức thanh toán:** Hỗ trợ **Tiền mặt tại quầy**, **Ví nội bộ trên web**, **VNPay** và **ZaloPay**.\n- **Quy định đặt cọc:** Các dịch vụ cắt/gội thông thường không bắt buộc cọc; các dịch vụ hóa chất thời lượng dài (như Uốn/Nhuộm cao cấp) hệ thống sẽ thông báo mức cọc rõ ràng khi đặt.\n- **Hủy / Đổi lịch:** Bạn có thể chủ động xem và hủy lịch trực tuyến trong mục *Lịch sử đặt hẹn* trước giờ hẹn quy định, hoặc nhờ Lễ tân hỗ trợ dời giờ nhanh chóng.\n\n[Đặt lịch ngay](/booking)`;
  }

  // 7. Chào hỏi / Cảm ơn / Tạm biệt
  if (/\b(xin chao|chao|hello|\bhi\b|\balo\b|hey|co ai khong)\b/.test(norm)) {
    return `Chào bạn! Chào mừng bạn đến với **Vintage Fade Barber** 💈\n\nMình có thể hỗ trợ nhanh cho bạn các thông tin:\n- Xem **bảng giá dịch vụ** (Cắt tóc nam từ **120.000 VND**, Uốn, Nhuộm, Gội thư giãn...)\n- Kiểm tra **khung giờ còn trống** hôm nay / ngày mai\n- **Tư vấn kiểu tóc** hợp khuôn mặt & giới thiệu **đội ngũ Barber**\n- Tra cứu **mã giảm giá (Voucher)** hiện có\n\nBạn đang quan tâm đến dịch vụ nào hoặc muốn đặt lịch vào khung giờ nào ạ?\n\n[Đặt lịch ngay](/booking)`;
  }

  if (/\b(cam on|thank|thanks|ok|oke|tuyet voi|tam biet|bye)\b/.test(norm)) {
    return `Dạ không có chi ạ! Rất hân hạnh được hỗ trợ bạn. Hẹn sớm được đón tiếp bạn tại **Vintage Fade Barber** (*123 Đường Cầu Giấy, Hà Nội*) nhé! Nếu cần đặt chỗ trước, bạn bấm vào đây nha:\n\n[Đặt lịch ngay](/booking)`;
  }

  // 8. Mặc định thông minh khi câu hỏi tự do khác: Tóm tắt thông tin hữu ích nhất từ DB
  const featuredServices = services
    .slice(0, 5)
    .map((s) => `- **${s.name}**: ${formatVND(s.price)} (${s.duration_minutes} phút)`)
    .join("\n");

  return `Dạ cảm ơn bạn đã nhắn tin cho **Vintage Fade Barber**! Hiện tiệm mở cửa từ **08:00 – 20:00** hàng ngày tại **123 Đường Cầu Giấy, Hà Nội**.\n\nMột số dịch vụ nổi bật tại tiệm:\n${featuredServices || "- **Cắt tóc nam**: **120.000 VND** (30 phút)"}\n\nBạn có thể hỏi mình cụ thể hơn về:\n1. *"Xem bảng giá dịch vụ"* hoặc *"Mã giảm giá"*\n2. *"Hôm nay / Ngày mai còn giờ trống không?"*\n3. *"Tư vấn kiểu tóc cho mặt tròn / mặt vuông / mặt dài"*\n4. Hoặc bấm **"Cần gặp nhân viên hỗ trợ"** để chat trực tiếp với Lễ tân nhé!\n\n[Đặt lịch ngay](/booking)`;
}

// ============================================================================
// ENGLISH VARIANT of the offline assistant (used when the customer's UI language is English)
// ============================================================================
function extractTargetDateEn(norm) {
  const today = getTodayVN();
  const shift = (days) => {
    const target = new Date(today);
    target.setDate(today.getDate() + days);
    return toISODate(target);
  };

  if (/\b(day after tomorrow|in 2 days|in two days)\b/.test(norm)) {
    const iso = shift(2);
    return { iso, label: `the day after tomorrow (${formatDisplayDate(iso)})`, explicit: true };
  }
  if (/\b(tomorrow|tmrw|tmr)\b/.test(norm)) {
    const iso = shift(1);
    return { iso, label: `tomorrow (${formatDisplayDate(iso)})`, explicit: true };
  }
  if (/\b(today|tonight|this morning|this afternoon|this evening|right now)\b/.test(norm)) {
    const iso = toISODate(today);
    return { iso, label: `today (${formatDisplayDate(iso)})`, explicit: true };
  }

  const numeric = norm.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/) || norm.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](20\d{2}))?\b/);
  if (numeric) {
    const parsed = extractTargetDate(norm);
    if (parsed.explicit) {
      return { iso: parsed.iso, label: `${formatDisplayDate(parsed.iso)}`, explicit: true };
    }
  }

  const iso = toISODate(today);
  return { iso, label: `today (${formatDisplayDate(iso)})`, explicit: false };
}

async function answerOfflineEnglish({ norm, normLastBot, services, barbers, vouchers }) {
  const dateInfo = extractTargetDateEn(norm);

  const matchedBarber = barbers.find((b) => {
    const fullName = b.employee?.user?.fullName || "";
    const normName = normalizeVN(fullName);
    if (!normName) return false;
    if (norm.includes(normName)) return true;
    const parts = normName.split(" ").filter((w) => w.length >= 3);
    return parts.some((part) => new RegExp(`\\b${part}\\b`).test(norm));
  });

  const asksPrice = /\b(price|prices|pricing|cost|costs|how much|price list|rates?|fees?)\b/.test(norm);

  // 1. Available time slots / schedule
  const isAskingSchedule =
    !asksPrice &&
    (/\b(available|availability|free slots?|open slots?|time slots?|slots?|free time|any times?|openings?|when can i|book|booking|appointment|schedule|reserve)\b/.test(norm) ||
      (dateInfo.explicit && /\b(time|times|slot|slots|hour|hours|cut|free|available|open|book|booking)\b/.test(norm)) ||
      (dateInfo.explicit && /\b(available time slots|free time slots|which day|what day)\b/.test(normLastBot)));

  if (isAskingSchedule) {
    const slots = await fetchLocalAvailableSlots({
      date: dateInfo.iso,
      duration: 30,
      barberId: matchedBarber?.id || null,
    });

    const barberTitle = matchedBarber ? ` with barber **${matchedBarber.employee?.user?.fullName}**` : "";

    if (slots.length === 0) {
      const tomorrow = getTodayVN();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowIso = toISODate(tomorrow);
      if (dateInfo.iso !== tomorrowIso) {
        const tomorrowSlots = await fetchLocalAvailableSlots({
          date: tomorrowIso,
          duration: 30,
          barberId: matchedBarber?.id || null,
        });
        if (tomorrowSlots.length > 0) {
          const preview = tomorrowSlots.slice(0, 10).join(", ");
          return `Unfortunately the time slots${barberTitle} for **${dateInfo.label}** are fully booked or past closing time.\n\nHowever, **tomorrow (${formatDisplayDate(tomorrowIso)})** we still have plenty of great slots available, such as: **${preview}**${tomorrowSlots.length > 10 ? "..." : ""}.\n\nTap the button below to reserve your spot now!\n\n[Book now](/booking)`;
        }
      }
      return `There are currently no suitable free time slots${barberTitle} for **${dateInfo.label}**. You can pick another day or check the details on the booking page!\n\n[Book now](/booking)`;
    }

    const morning = slots.filter((t) => t < "12:00");
    const afternoon = slots.filter((t) => t >= "12:00" && t < "17:30");
    const evening = slots.filter((t) => t >= "17:30");

    const lines = [`For **${dateInfo.label}**${barberTitle}, **Vintage Fade Barber** currently has **${slots.length} available time slots**:`];
    if (morning.length > 0) lines.push(`- **Morning:** ${morning.join(", ")}`);
    if (afternoon.length > 0) lines.push(`- **Afternoon:** ${afternoon.join(", ")}`);
    if (evening.length > 0) lines.push(`- **Evening:** ${evening.join(", ")}`);
    const cutService = services.find((s) => normalizeVN(s.name).includes("cat toc nam"));
    const cutInfo = cutService
      ? `${formatVND(cutService.price)} (${cutService.duration_minutes} min)`
      : "**120.000 VND**";
    lines.push(`\nThe standard **Men's Haircut** (Cắt tóc nam) costs ${cutInfo}. Tap the button below to choose your barber and reserve your spot now!\n\n[Book now](/booking)`);
    return lines.join("\n");
  }

  // 2. Hairstyle advice by face shape or style name
  const isAskingHairAdvice =
    /\b(hairstyles?|hair styles?|style advice|recommend|suggest|suggestions?|advice|advise|face shape|round face|square face|long face|oval face|thin face|high forehead|big forehead|curly hair|wavy hair|thin hair|side part|undercut|mullet|french crop|ivy league|layers?|mohican|pompadour|buzz cut|quiff|what style|which style|suit me|suits me|look good)\b/.test(norm) ||
    (/\b(round|square|long|oval|diamond|heart|thin|chubby)\b/.test(norm) && normLastBot.includes("face"));

  if (isAskingHairAdvice) {
    const cutService = services.find((s) => normalizeVN(s.name).includes("cat toc nam"));
    const permService = services.find((s) => normalizeVN(s.name).includes("uon tieu chuan"));
    const downPerm = services.find((s) => normalizeVN(s.name).includes("ep side"));
    const cutPrice = cutService ? formatVND(cutService.price) : "**120.000 VND**";
    const permPrice = permService ? formatVND(permService.price) : "**350.000 VND**";
    const downPermPrice = downPerm ? formatVND(downPerm.price) : "**150.000 VND**";

    if (/\b(round|chubby)\b/.test(norm)) {
      return `For a **round face**, go for styles with height on top or a side part for volume, with tidy fades on the sides so your face looks slimmer and more defined:\n\n- **Voluminous Side Part 7/3:** Gentlemanly and elongates the face proportions beautifully.\n- **Textured Quiff / Pompadour:** A neat, masculine lifted fringe.\n- **Ivy League:** Short, modern and very easy to maintain.\n\n💡 **Suggested package:** **Men's Haircut** (Cắt tóc nam) (${cutPrice}) combined with **Down Perm** (Ép side) (${downPermPrice}) to keep the sides neat and flat.\n\n[Book now](/booking)`;
    }
    if (/\b(square|angular|strong jaw|jawline)\b/.test(norm)) {
      return `A **square face** is very masculine! You can either soften the lines or fully embrace the angular look:\n\n- **Soft Side Part / Lightly Permed Layers:** Balances the jawline and looks youthful.\n- **Buzz Cut Fade / Crew Cut:** Sharp, strong and a true modern-gentleman look.\n- **French Crop:** High, crisp fades with a short textured fringe.\n\n💡 **Suggested package:** **Men's Haircut** (Cắt tóc nam) (${cutPrice}) or combine it with a **Standard Perm** (Uốn tiêu chuẩn) (${permPrice}) for natural volume.\n\n[Book now](/booking)`;
    }
    if (/\b(long|thin|slim|skinny|high forehead|big forehead|tall forehead)\b/.test(norm)) {
      return `For a **long / thin face or a high forehead**, the trick is to choose a style with a fringe that lightly covers the forehead and to keep moderate thickness on the sides:\n\n- **Layered Fringe / Drooping Side Part (6/4 or 7/3):** Hides a high forehead and balances the face length.\n- **Textured Curly French Crop:** A youthful straight fringe that makes hair look thicker.\n- **Curly Mullet Fade:** Edgy, adds harmonious volume.\n\n💡 **Suggested package:** **Men's Haircut** (Cắt tóc nam) (${cutPrice}) combined with a **Standard Perm** (Uốn tiêu chuẩn) (${permPrice}) for thick, volumized hair that holds its shape all day.\n\n[Book now](/booking)`;
    }
    if (/\b(oval|diamond|heart)\b/.test(norm)) {
      return `You have a **very well-balanced face shape**, so most trending hairstyles will suit you:\n\n- **Classic Side Part / Ivy League:** Elegant and refined.\n- **Textured Quiff / Undercut:** Youthful and energetic.\n- **Mullet Layer / Trendy Curly Perm:** Stand-out and fashionable.\n\nThe **Men's Haircut** (Cắt tóc nam) at our shop costs ${cutPrice}. You can also drop by and let our Senior/Master Barbers advise you in person!\n\n[Book now](/booking)`;
    }

    return `**Vintage Fade Barber** would be happy to advise you on a hairstyle that fits you perfectly! Quick guide by face shape:\n\n- **Round face:** *Voluminous Side Part 7/3, Textured Quiff, Ivy League* (make the face look slimmer).\n- **Square face:** *French Crop, Buzz Cut Fade, lightly permed Side Part*.\n- **Long face / High forehead:** *Layered drooping fringe, Side Part 6/4, textured Crop with perm*.\n- **Oval face:** Suits almost everything from *Undercut, Pompadour* to *Ivy League*.\n\nThe **Men's Haircut** (Cắt tóc nam) costs ${cutPrice} (combine it with **Down Perm** (Ép side) ${downPermPrice} or **Standard Perm** (Uốn tiêu chuẩn) ${permPrice}). Which group does your face shape or hair type fall into so I can advise you better?\n\n[Book now](/booking)`;
  }

  // 3. Barber team
  if (/\b(barbers?|stylists?|hairdressers?|team|staff|who cuts|who will cut|masters?|seniors?|experienced|skilled)\b/.test(norm) || matchedBarber) {
    if (barbers.length > 0) {
      if (matchedBarber) {
        const bName = matchedBarber.employee?.user?.fullName || "Barber";
        return `**${bName}** is currently a **${matchedBarber.level} Barber** at Vintage Fade Barber (Rating: **${matchedBarber.averageRating}⭐**).\n- **Strengths:** ${matchedBarber.description}\n\nYou can ask me *"Does ${bName} have any free slots tomorrow?"* or tap the button below to book **${bName}** directly!\n\n[Book now](/booking)`;
      }
      const barberList = barbers
        .map((b) => {
          const name = b.employee?.user?.fullName || `Barber #${b.id}`;
          return `- **${name}** (*${b.level} Barber* – **${b.averageRating}⭐**): ${b.description}`;
        })
        .join("\n");
      return `Our professional barber team at **Vintage Fade Barber** includes:\n\n${barberList}\n\nAll of our barbers have many years of experience creating precise styles. Which barber would you like to book with?\n\n[Book now](/booking)`;
    }
  }

  // 4. Vouchers / promotions
  if (/\b(vouchers?|promotions?|promo|promo codes?|discounts?|coupons?|deals?|offers?|sale)\b/.test(norm)) {
    if (vouchers.length > 0) {
      const vLines = vouchers.map((v) => {
        const discountStr =
          v.discountType === "PERCENT"
            ? `**${v.discountValue}%** off${v.maxDiscountAmount ? ` (up to ${formatVND(v.maxDiscountAmount)})` : ""}`
            : `${formatVND(v.discountValue)} off`;
        const minStr = Number(v.minOrderAmount) > 0 ? ` for orders from ${formatVND(v.minOrderAmount)}` : " on any order";
        return `- Code \`${v.code}\`: ${discountStr}${minStr}.`;
      });
      return `**Vintage Fade Barber** currently has these great offers for customers who book:\n\n${vLines.join("\n")}\n\nJust enter the code at the booking confirmation step to get the discount instantly!\n\n[Book now](/booking)`;
    }
    return `We regularly update promotions right at the booking checkout step. Open the booking page to check which vouchers are available!\n\n[Book now](/booking)`;
  }

  // 5. Prices / specific services / full price list
  const serviceKeywords = [
    { regex: /\b(kids?|child|children|boys?)\b/, match: "tre em" },
    { regex: /\b(haircut|hair cut|cut|trim|men'?s cut)\b/, match: "cat toc" },
    { regex: /\b(perm|perms|curl|curls|curly|curling|wave|waves)\b/, match: "uon" },
    { regex: /\b(dye|dyeing|color|colour|coloring|colouring|gray|grey|gray hair|grey hair)\b/, match: "nhuom" },
    { regex: /\b(bleach|bleaching)\b/, match: "tay" },
    { regex: /\b(down perm|side press|straighten|straightening)\b/, match: "ep side" },
    { regex: /\b(shampoo|hair wash|wash|relaxing wash|neck and shoulder|massage)\b/, match: "goi" },
    { regex: /\b(ear wax|earwax|ear cleaning)\b/, match: "ray tai" },
    { regex: /\b(facial|skin care|skincare|face care|spa)\b/, match: "da mat" },
    { regex: /\b(hair treatment|hair repair|restoration|restorative|lipid|conditioning)\b/, match: "phuc hoi" },
  ];

  const matchedSpecificKeys = serviceKeywords.filter((k) => k.regex.test(norm)).map((k) => k.match);
  if (matchedSpecificKeys.length > 0 && services.length > 0) {
    const matchedServices = services.filter((s) => {
      const sNorm = normalizeVN(s.name);
      return matchedSpecificKeys.some((mk) => sNorm.includes(mk));
    });
    if (matchedServices.length > 0) {
      const list = matchedServices
        .map(
          (s) =>
            `- **${s.name}**: ${formatVND(s.price)} (*${s.duration_minutes} min*)${s.description ? ` – ${s.description}` : ""}`
        )
        .join("\n");
      return `Here are the details and prices for the services you are interested in at **Vintage Fade Barber**:\n\n${list}\n\nWould you like to check today's free slots or book ahead?\n\n[Book now](/booking)`;
    }
  }

  if ((asksPrice || /\b(services?|menu|packages?)\b/.test(norm)) && services.length > 0) {
    const list = services
      .map((s) => `- **${s.name}**: ${formatVND(s.price)} (*${s.duration_minutes} min*)`)
      .join("\n");
    return `Here is the **price list of all available services** at **Vintage Fade Barber**:\n\n${list}\n\nYou can combine several services in a single appointment so you don't have to wait!\n\n[Book now](/booking)`;
  }

  // 6. Opening hours / address / contact / payment / cancellation
  if (/\b(opening hours|open|opens|close|closes|closing|hours|what time|weekends?|sunday|saturday|holidays?|address|location|where|branch|phone|hotline|contact|directions?)\b/.test(norm)) {
    return `Here is the information about **Vintage Fade Barber**:\n\n- **Opening hours:** **08:00 – 20:00** every day of the week (including Saturdays, Sundays & public holidays).\n- **Address:** **123 Đường Cầu Giấy, Quận Cầu Giấy, Hà Nội**.\n- **Note:** We recommend booking in advance on the website (up to 14 days ahead) to secure your preferred time slot and barber without waiting!\n\n[Book now](/booking)`;
  }

  if (/\b(payment|payments|pay|bank transfer|transfer|zalopay|vnpay|cash|deposit|wallet|refund|cancel|cancellation|reschedule|change (my )?(time|appointment|booking))\b/.test(norm)) {
    return `**Payment, Deposit & Cancellation/Rescheduling** policy at **Vintage Fade Barber**:\n\n- **Payment methods:** **Cash at the counter**, **in-app Wallet**, **VNPay** and **ZaloPay** are supported.\n- **Deposit policy:** Regular cut/wash services do not require a deposit; for long chemical services (such as Premium Perm/Dye) the system will clearly show the deposit amount when you book.\n- **Cancel / Reschedule:** You can view and cancel your booking online under *Booking History* before the allowed cutoff time, or ask our receptionist to quickly move your appointment.\n\n[Book now](/booking)`;
  }

  // 7. Greeting / thanks / goodbye
  if (/\b(hello|hi|hey|good morning|good afternoon|good evening|greetings|anyone there|anybody there)\b/.test(norm)) {
    return `Hello! Welcome to **Vintage Fade Barber** 💈\n\nI can quickly help you with:\n- Viewing the **service price list** (Men's Haircut from **120.000 VND**, Perm, Dye, Relaxing Wash...)\n- Checking **available time slots** today / tomorrow\n- **Hairstyle advice** for your face shape & meeting our **Barber team**\n- Looking up current **vouchers (discount codes)**\n\nWhich service are you interested in, or what time would you like to book?\n\n[Book now](/booking)`;
  }

  if (/\b(thanks?|thank you|thx|ok|okay|great|awesome|perfect|bye|goodbye|see you)\b/.test(norm)) {
    return `You're welcome! It's a pleasure to help you. We look forward to welcoming you at **Vintage Fade Barber** (*123 Đường Cầu Giấy, Hà Nội*)! If you'd like to reserve in advance, just tap here:\n\n[Book now](/booking)`;
  }

  // 8. Smart default
  const featuredServices = services
    .slice(0, 5)
    .map((s) => `- **${s.name}**: ${formatVND(s.price)} (${s.duration_minutes} min)`)
    .join("\n");

  return `Thank you for messaging **Vintage Fade Barber**! We are open from **08:00 – 20:00** every day at **123 Đường Cầu Giấy, Hà Nội**.\n\nSome of our featured services:\n${featuredServices || "- **Men's Haircut** (Cắt tóc nam): **120.000 VND** (30 min)"}\n\nYou can ask me more specifically about:\n1. *"View the price list"* or *"Discount codes"*\n2. *"Any free slots today / tomorrow?"*\n3. *"Hairstyle advice for a round / square / long face"*\n4. Or tap **"Talk to a support agent"** to chat directly with our receptionist!\n\n[Book now](/booking)`;
}
