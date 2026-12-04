import {
  Review,
  ServiceReview,
  Booking,
  User,
  Barber,
  BookingService,
  Service,
  Employee,
} from "../../../models/index.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { Op } from "sequelize";

export const getAll = asyncHandler(async (req, res) => {
  const {
    bookingId,
    rating,
    barberId,
    startDate,
    endDate,
    status,
    page = 1,
    limit = 10,
  } = req.query;

  const condition = {};

  if (bookingId && !isNaN(bookingId)) condition.bookingId = bookingId;
  if (rating && !isNaN(rating)) condition.barberRating = rating;
  if (barberId && !isNaN(barberId)) condition.barberId = barberId;
  if (status) condition.status = status;
  if (startDate && endDate) {
    const endOfDay = new Date(endDate);
    endOfDay.setHours(23, 59, 59, 999);
    condition.createdAt = {
      [Op.between]: [new Date(startDate), endOfDay],
    };
  }

  const offset = (page - 1) * limit;

  const { count, rows: reviews } = await Review.findAndCountAll({
    limit: parseInt(limit, 10),
    offset: parseInt(offset, 10),
    where: condition,
    order: [["createdAt", "DESC"]],
    distinct: true,
    include: [
      {
        model: User,
        as: "customer",
        attributes: ["id", "fullName", "phone", "avatarUrl"],
      },
      {
        model: Barber,
        as: "barber",
        include: [
          {
            model: Employee,
            as: "employee",
            include: [
              {
                model: User,
                as: "user",
                attributes: ["id", "fullName", "avatarUrl"],
              },
            ],
          },
        ],
      },
      {
        model: ServiceReview,
        as: "serviceReviews",
        attributes: ["id", "rating"],
        include: [
          {
            model: BookingService,
            as: "bookingService",
            attributes: ["id"],
            include: [
              {
                model: Service,
                as: "service",
                attributes: ["id", "name"],
              },
            ],
          },
        ],
      },
      {
        model: Booking,
        as: "booking",
        attributes: ["id", "bookingCode", "bookingDate"],
      },
    ],
  });

  return res.status(200).json({
    message: "Lấy danh sách thành công",
    totalItems: count,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page, 10),
    reviews,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const review = await Review.findByPk(id, {
    include: [
      {
        model: User,
        as: "customer",
        attributes: ["id", "fullName", "phone", "avatarUrl"],
      },
      {
        model: Barber,
        as: "barber",
        include: [
          {
            model: Employee,
            as: "employee",
            include: [
              {
                model: User,
                as: "user",
                attributes: ["id", "fullName", "avatarUrl"],
              },
            ],
          },
        ],
      },
      {
        model: ServiceReview,
        as: "serviceReviews",
        attributes: ["id", "rating"],
        include: [
          {
            model: BookingService,
            as: "bookingService",
            attributes: ["id"],
            include: [
              {
                model: Service,
                as: "service",
                attributes: ["id", "name"],
              },
            ],
          },
        ],
      },
      {
        model: Booking,
        as: "booking",
        attributes: ["id", "bookingCode", "bookingDate"],
      },
    ],
  });

  if (!review) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  return res.status(200).json({
    message: "Lấy chi tiết đánh giá thành công",
    review,
  });
});

export const create = asyncHandler(async (req, res) => {
  const {
    bookingId,
    customerId,
    barberId,
    barberRating,
    comment,
    imageUrl,
    serviceReviews,
  } = req.body;

  const booking = await Booking.findByPk(bookingId);
  if (!booking) {
    return res.status(404).json({
      message: "Không tìm thấy thông tin lịch đặt",
    });
  }

  if (booking.status !== "COMPLETED") {
    return res
      .status(400)
      .json({ message: "Lịch đặt chưa hoàn thành! Không thể đánh giá" });
  }

  const existingReview = await Review.findOne({ where: { bookingId } });
  if (existingReview) {
    return res.status(400).json({
      message: "Lịch đặt này đã được đánh giá",
    });
  }

  const newReview = await Review.create(
    {
      bookingId,
      customerId,
      barberId,
      barberRating,
      comment,
      imageUrl,
      status: "PENDING",
      serviceReviews: serviceReviews || [],
    },
    {
      include: [
        {
          model: ServiceReview,
          as: "serviceReviews",
        },
      ],
    },
  );

  return res.status(201).json({
    message: "Gửi đánh giá thành công",
    review: newReview,
  });
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const validStatuses = ["PENDING", "APPROVED", "REJECTED"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      message: "Trạng thái không hợp lệ",
    });
  }

  const review = await Review.findByPk(id);
  if (!review) {
    return res.status(404).json({
      message: "Không tìm thấy đánh giá",
    });
  }

  review.status = status;
  await review.save();

  let actionMessage = "Đã cập nhật trạng thái đánh giá";
  if (status === "REJECTED") actionMessage = "Đã ẩn đánh giá vi phạm";
  if (status === "APPROVED") actionMessage = "Đã duyệt đánh giá công khai";

  return res.status(200).json({
    message: actionMessage,
    review,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const review = await Review.findByPk(id);
  if (!review) {
    return res.status(404).json({
      message: "Không tìm thấy đánh giá",
    });
  }

  await review.destroy();

  return res.status(200).json({
    message: "Xóa đánh giá thành công",
  });
});

export const moderateReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["APPROVED", "REJECTED"].includes(status)) {
    return res.status(400).json({
      message: "Trạng thái không hợp lệ. Chỉ chấp nhận APPROVED hoặc REJECTED",
    });
  }

  const review = await Review.findByPk(id);
  if (!review) {
    return res.status(404).json({ message: "Không tìm thấy đánh giá" });
  }

  if (review.status === "APPROVED") {
    return res
      .status(400)
      .json({ message: "Đánh giá này đã được duyệt trước đó, không thể thay đổi." });
  }

  review.status = status;
  await review.save();

  if (status === "APPROVED") {
    const barber = await Barber.findByPk(review.barberId);

    const totalReviews = await Review.count({
      where: { barberId: barber.id, status: "APPROVED" },
    });

    const sumRating = await Review.sum("barberRating", {
      where: { barberId: barber.id, status: "APPROVED" },
    });

    barber.totalReviews = totalReviews;
    barber.averageRating = (sumRating / totalReviews).toFixed(1);
    await barber.save();
  }

  return res.status(200).json({
    message:
      status === "APPROVED"
        ? "Đã duyệt đánh giá thành công"
        : "Đã từ chối đánh giá",
    review,
  });
});


// Thống kê tổng quan đánh giá (dùng cho Admin và khu "Khách hàng đánh giá" trên web khách)
export const getSummary = asyncHandler(async (req, res) => {
  const rows = await Review.findAll({
    attributes: ["status", "barberRating", "comment"],
    raw: true,
  });

  const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let ratingSum = 0;
  let ratedCount = 0;
  let withComment = 0;

  for (const r of rows) {
    if (counts[r.status] !== undefined) counts[r.status] += 1;
    if (r.status !== "APPROVED") continue;
    const star = Number(r.barberRating);
    if (star >= 1 && star <= 5) {
      distribution[star] += 1;
      ratingSum += star;
      ratedCount += 1;
    }
    if (r.comment && String(r.comment).trim()) withComment += 1;
  }

  return res.status(200).json({
    total: rows.length,
    pending: counts.PENDING,
    approved: counts.APPROVED,
    rejected: counts.REJECTED,
    average: ratedCount ? Number((ratingSum / ratedCount).toFixed(2)) : 0,
    ratedCount,
    withComment,
    distribution,
  });
});
