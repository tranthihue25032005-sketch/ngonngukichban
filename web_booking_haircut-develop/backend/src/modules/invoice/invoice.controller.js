import * as repository from "./invoice.repository.js";
import { asyncHandler } from "../../lib/asyncHandler.js";

export const getInvoices = asyncHandler(async (req, res) => {
  const { page, limit, search, paymentStatus, paymentMethod, startDate, endDate } = req.query;

  const parsedPage = parseInt(page) || 1;
  const parsedLimit = parseInt(limit) || 100;

  const filters = { search, paymentStatus, paymentMethod, startDate, endDate };
  const pagination = {
    offset: (parsedPage - 1) * parsedLimit,
    limit: parsedLimit,
  };

  const result = await repository.getInvoices(filters, pagination);

  return res.status(200).json({
    success: true,
    message: "Lấy danh sách Hóa đơn thành công",
    data: {
      invoices: result.rows,
      totalItems: result.count,
      currentPage: parsedPage,
      totalPages: Math.ceil(result.count / parsedLimit),
    },
  });
});

export const getInvoiceDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const invoice = await repository.getInvoiceById(id);

  if (!invoice) {
    return res.status(404).json({ success: false, message: "Hóa đơn không tồn tại" });
  }

  return res.status(200).json({
    success: true,
    message: "Lấy chi tiết Hóa đơn thành công",
    data: invoice,
  });
});
