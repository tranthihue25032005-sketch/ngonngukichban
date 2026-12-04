import * as repository from "./revenue.repository.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { generateRevenueExcelBuffer } from "./revenue.helper.js";
import * as bookingRepo from "../booking/booking.repository.js";
import { USER_ROLES } from "../../lib/constants.js";

export const getDashboardMetrics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const metrics = await repository.getDashboardMetrics({ startDate, endDate });

  return res.status(200).json({
    success: true,
    message: "Lấy dữ liệu Dashboard thành công",
    data: metrics,
  });
});

export const getRevenues = asyncHandler(async (req, res) => {
  const { page, limit, search, paymentMethod, startDate, endDate } = req.query;

  const filters = { search, paymentMethod, startDate, endDate };
  const pagination = {
    offset: (parseInt(page || 1) - 1) * parseInt(limit || 10),
    limit: parseInt(limit || 10),
  };

  const result = await repository.getRevenueList(filters, pagination);

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách Doanh thu thành công",
    data: {
      revenues: result.rows,
      totalItems: result.count,
      currentPage: parseInt(page || 1),
      totalPages: Math.ceil(result.count / parseInt(limit || 10)),
    },
  });
});

export const exportRevenue = asyncHandler(async (req, res) => {
  const { search, paymentMethod, startDate, endDate } = req.query;

  const filters = { search, paymentMethod, startDate, endDate };
  
  const pagination = { offset: 0, limit: 100000 };
  const result = await repository.getRevenueList(filters, pagination);

  // Sinh file Excel dạng buffer
  const buffer = await generateRevenueExcelBuffer(result.rows);

  // Đặt tên file
  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = `DoanhThu_${dateStr}.xlsx`;

  // Set HTTP headers cho file Excel
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename=${fileName}`);
  
  return res.send(buffer);
});

export const getStatistics = asyncHandler(async (req, res) => {
  const { startDate, endDate, groupBy } = req.query;
  const filters = { startDate, endDate, groupBy: groupBy || 'day' };

  const data = await repository.getRevenueStatistics(filters);

  return res.status(200).json({
    success: true,
    message: "Lấy thống kê Doanh thu thành công",
    data,
  });
});

export const getBarberIncomes = asyncHandler(async (req, res) => {
  const { startDate, endDate, barberId } = req.query;
  const filters = { startDate, endDate, barberId };

  const data = await repository.getBarberIncomes(filters);

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách thu nhập thợ thành công",
    data,
  });
});

export const getBarberIncomeDetails = asyncHandler(async (req, res) => {
  let { barberId } = req.params;
  
  if (req.user && req.user.role === USER_ROLES.BARBER) {
    const actualBarberId = await bookingRepo.getBarberIdByUserId(req.user.id);
    if (actualBarberId) {
      barberId = actualBarberId;
    }
  }

  const { startDate, endDate, page, limit } = req.query;
  
  const filters = {
    startDate,
    endDate,
    page: parseInt(page || 1),
    limit: parseInt(limit || 10)
  };

  const data = await repository.getBarberIncomeDetails(barberId, filters);

  return res.status(200).json({
    success: true,
    message: "Lấy chi tiết thu nhập thợ thành công",
    data: {
      details: data.rows,
      totalItems: data.count,
      currentPage: filters.page,
      totalPages: Math.ceil(data.count / filters.limit)
    },
  });
});
