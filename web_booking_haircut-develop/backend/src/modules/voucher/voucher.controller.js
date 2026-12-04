import * as repository from "./voucher.repository.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { sequelize } from "../../config/database.js";
import Service from "../../../models/service.model.js";
import { validateAndCalculateVoucher } from "../booking/booking.helper.js";

export const getVouchers = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search,
    status,
    discountType,
    sortBy = "created_at",
    sortOrder = "DESC",
  } = req.query;

  const filters = { search, status, discountType };
  
  const pagination = {
    offset: (parseInt(page) - 1) * parseInt(limit),
    limit: parseInt(limit),
  };

  const sort = { sortBy, sortOrder };

  const result = await repository.getVouchers(filters, pagination, sort);

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách Voucher thành công",
    data: {
      ...result,
      currentPage: parseInt(page),
      totalPages: Math.ceil(result.totalItems / parseInt(limit)),
    },
  });
});

export const getVoucherDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const voucher = await repository.getVoucherById(id);

  if (!voucher) return res.status(404).json({ success: false, message: "Voucher không tồn tại" });

  return res.status(200).json({
    success: true,
    message: "Lấy chi tiết Voucher thành công",
    data: voucher,
  });
});

export const createVoucher = asyncHandler(async (req, res) => {
  const { code } = req.body;

  // Kiểm tra mã đã tồn tại chưa
  const existingVoucher = await repository.getVoucherByCode(code.toUpperCase());
  if (existingVoucher) return res.status(400).json({ success: false, message: "Mã Voucher đã tồn tại" });

  const transaction = await sequelize.transaction();

  try {
    const payload = {
      ...req.body,
      code: req.body.code.toUpperCase(), // Ép hoa
      usedCount: 0,
      status: "ACTIVE", // Mặc định
    };

    const newVoucher = await repository.createVoucherTransaction(payload, transaction);

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: "Tạo mới Voucher thành công",
      data: newVoucher,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error in createVoucher:", error);
    return res.status(500).json({success: false, message: "Lỗi Server",});
  }
});

export const updateVoucher = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const voucher = await repository.getVoucherById(id);
  if (!voucher) return res.status(404).json({ success: false, message: "Voucher không tồn tại" });

  // Nếu cập nhật discountType thành PERCENT hoặc update discountValue trong khi đang là PERCENT
  const finalDiscountType = req.body.discountType || voucher.discountType;
  const finalDiscountValue = req.body.discountValue !== undefined ? req.body.discountValue : voucher.discountValue;
  const finalMaxDiscount = req.body.maxDiscountAmount !== undefined ? req.body.maxDiscountAmount : voucher.maxDiscountAmount;

  if (finalDiscountType === "PERCENT") {
    if (finalDiscountValue > 100) {
      return res.status(400).json({
        success: false,
        message: "Giá trị giảm theo phần trăm không được vượt quá 100%",
      });
    }
    if (!finalMaxDiscount) {
      return res.status(400).json({
        success: false,
        message: "Bắt buộc phải có số tiền giảm tối đa (maxDiscountAmount) khi chọn loại PERCENT",
      });
    }
  }

  if (req.body.quantity !== undefined && req.body.quantity !== null) {
    if (req.body.quantity < voucher.usedCount) {
      return res.status(400).json({
        success: false,
        message: `Số lượng không được nhỏ hơn số lượt đã sử dụng (${voucher.usedCount})`,
      });
    }
  }

  const transaction = await sequelize.transaction();

  try {
    const updatedVoucher = await repository.updateVoucherTransaction(voucher, req.body, transaction);
    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Cập nhật Voucher thành công",
      data: updatedVoucher,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error in updateVoucher:", error);
    return res.status(500).json({success: false, message: "Lỗi Server",});
  }
});

export const updateVoucherStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const voucher = await repository.getVoucherById(id);
  if (!voucher) return res.status(404).json({ success: false, message: "Voucher không tồn tại" });

  const transaction = await sequelize.transaction();

  try {
    const updatedVoucher = await repository.updateVoucherTransaction(voucher, { status }, transaction);
    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Cập nhật trạng thái Voucher thành công",
      data: updatedVoucher,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error in updateVoucherStatus:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi Server",
    });
  }
});

export const getAvailableVouchers = asyncHandler(async (req, res) => {
  const vouchers = await repository.getAvailableVouchers();

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách Voucher khả dụng thành công",
    data: vouchers,
  });
});

export const applyVoucher = asyncHandler(async (req, res) => {
  const { voucherCode, serviceIds } = req.body;

  // Tính toán subtotal từ serviceIds
  const services = await Service.findAll({
    where: { id: serviceIds },
    attributes: ["id", "price"],
  });

  if (services.length !== serviceIds.length) {
    return res.status(400).json({
      success: false,
      message: "Một hoặc nhiều dịch vụ không tồn tại",
    });
  }

  const subtotal = services.reduce((total, service) => total + parseFloat(service.price), 0);

  // Lấy voucher
  const voucher = await repository.getVoucherByCode(voucherCode.toUpperCase());
  if (!voucher) {
    return res.status(404).json({
      success: false,
      message: "Mã Voucher không hợp lệ hoặc không tồn tại",
    });
  }

  // Tính toán và validate qua Helper
  const result = validateAndCalculateVoucher(voucher, subtotal);

  if (!result.isValid) {
    return res.status(400).json({
      success: false,
      message: result.message,
    });
  }

  // Trả về kết quả cho Frontend preview
  return res.status(200).json({
    success: true,
    message: "Áp dụng mã Voucher thành công",
    data: {
      voucherId: voucher.id,
      code: voucher.code,
      subtotal: result.subtotal,
      discountAmount: result.discountAmount,
      finalAmount: result.finalAmount,
    },
  });
});
