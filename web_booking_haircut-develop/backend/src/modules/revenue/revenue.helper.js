import ExcelJS from "exceljs";

export const generateRevenueExcelBuffer = async (invoices) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Doanh_Thu");

  // Định nghĩa các cột
  sheet.columns = [
    { header: "STT", key: "stt", width: 5 },
    { header: "Mã hóa đơn", key: "invoiceCode", width: 20 },
    { header: "Khách hàng", key: "customerName", width: 25 },
    { header: "SĐT", key: "customerPhone", width: 15 },
    { header: "Barber", key: "barberName", width: 25 },
    { header: "Tổng tiền", key: "totalAmount", width: 15 },
    { header: "Giảm giá", key: "discountAmount", width: 15 },
    { header: "Phải thanh toán", key: "finalAmount", width: 15 },
    { header: "Phương thức", key: "paymentMethod", width: 15 },
    { header: "Thời gian", key: "createdAt", width: 20 },
  ];

  // Format header row 
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).alignment = { horizontal: "center" };

  let totalRevenue = 0;

  // Đổ dữ liệu
  invoices.forEach((inv, index) => {
    const customer = inv.booking?.customer || {};
    const barberUser = inv.booking?.barber?.employee?.user || {};
    const payment = inv.booking?.payments?.[0] || {};

    const amount = parseFloat(inv.totalAmount || 0);
    totalRevenue += amount;

    sheet.addRow({
      stt: index + 1,
      invoiceCode: inv.invoiceCode,
      customerName: customer.fullName || "Khách vãng lai",
      customerPhone: customer.phone || "",
      barberName: barberUser.fullName || "",
      totalAmount: parseFloat(inv.subtotal || 0),
      discountAmount: parseFloat(inv.discountAmount || 0),
      finalAmount: amount,
      paymentMethod: payment.paymentMethod || "CASH",
      createdAt: inv.createdAt ? new Date(inv.createdAt).toLocaleString("vi-VN") : "",
    });
  });

  // Format các cột tiền tệ (VNĐ) - số nguyên
  ["F", "G", "H"].forEach(colLetter => {
    const col = sheet.getColumn(colLetter);
    col.numFmt = "#,##0";
  });

  // Dòng tổng kết
  const totalRow = sheet.addRow({
    customerName: "TỔNG CỘNG:",
    stt: invoices.length,
    finalAmount: totalRevenue,
  });

  totalRow.font = { bold: true };
  totalRow.getCell("customerName").alignment = { horizontal: "right" };
  totalRow.getCell("stt").alignment = { horizontal: "center" };
  totalRow.getCell("finalAmount").numFmt = "#,##0";

  // Tạo Buffer
  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
};
