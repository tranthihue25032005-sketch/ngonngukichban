import * as XLSX from "xlsx";
import dayjs from "dayjs";
import type { IService, IServiceCategory } from "../types/service";
import type { IServiceImportItem } from "../services/service.service";

export interface ParsedImportRow extends IServiceImportItem {
  _rowIndex: number;
  _valid: boolean;
  _error?: string;
}

function downloadBlob(content: string | BlobPart, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeXml(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildExportRecords(services: IService[], categoryMap: Map<number, IServiceCategory>) {
  return services.map((s) => ({
    id: s.id,
    name: s.name,
    category_id: s.category_id,
    category_name: categoryMap.get(s.category_id)?.name || "",
    price: Number(s.price || 0),
    duration_minutes: Number(s.duration_minutes || 0),
    description: s.description || "",
    image_url: s.image_url || "",
    is_spa: Boolean(s.is_spa),
    is_deposit_required: Boolean(s.is_deposit_required),
    deposit_percent: Number(s.deposit_percent || 0),
    commission_rate: Number(s.commission_rate || 0),
    status: s.status,
    created_at: s.created_at || "",
    updated_at: s.updated_at || "",
  }));
}

export function exportServicesToExcel(
  services: IService[],
  categoryMap: Map<number, IServiceCategory>,
  filePrefix = "DanhSachDichVu"
) {
  const rows = services.map((s, idx) => ({
    STT: idx + 1,
    ID: s.id,
    "Tên dịch vụ": s.name,
    "ID Danh mục": s.category_id,
    "Danh mục": categoryMap.get(s.category_id)?.name || "",
    "Giá (VND)": Number(s.price || 0),
    "Thời lượng (phút)": Number(s.duration_minutes || 0),
    "Mô tả": s.description || "",
    "Ảnh (URL)": s.image_url || "",
    "Đặt cọc": s.is_deposit_required ? "Có" : "Không",
    "% Đặt cọc": Number(s.deposit_percent || 0),
    "Hoa hồng (%)": Number(s.commission_rate || 0),
    "Trạng thái": s.status,
    "Ngày tạo": s.created_at ? dayjs(s.created_at).format("DD/MM/YYYY HH:mm") : "",
    "Ngày cập nhật": s.updated_at ? dayjs(s.updated_at).format("DD/MM/YYYY HH:mm") : "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 6 },
    { wch: 8 },
    { wch: 28 },
    { wch: 12 },
    { wch: 18 },
    { wch: 14 },
    { wch: 18 },
    { wch: 36 },
    { wch: 28 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "DichVu");
  XLSX.writeFile(workbook, `${filePrefix}_${dayjs().format("YYYYMMDD_HHmm")}.xlsx`);
}

export function exportServicesToJson(
  services: IService[],
  categoryMap: Map<number, IServiceCategory>,
  filePrefix = "DanhSachDichVu"
) {
  const records = buildExportRecords(services, categoryMap);
  const content = JSON.stringify(records, null, 2);
  downloadBlob(
    content,
    `${filePrefix}_${dayjs().format("YYYYMMDD_HHmm")}.json`,
    "application/json;charset=utf-8"
  );
}

export function exportServicesToXml(
  services: IService[],
  categoryMap: Map<number, IServiceCategory>,
  filePrefix = "DanhSachDichVu"
) {
  const records = buildExportRecords(services, categoryMap);
  const itemsXml = records
    .map(
      (r) => `  <service>
    <id>${escapeXml(r.id)}</id>
    <name>${escapeXml(r.name)}</name>
    <category_id>${escapeXml(r.category_id)}</category_id>
    <category_name>${escapeXml(r.category_name)}</category_name>
    <price>${escapeXml(r.price)}</price>
    <duration_minutes>${escapeXml(r.duration_minutes)}</duration_minutes>
    <description>${escapeXml(r.description)}</description>
    <image_url>${escapeXml(r.image_url)}</image_url>
    <is_spa>${escapeXml(r.is_spa)}</is_spa>
    <is_deposit_required>${escapeXml(r.is_deposit_required)}</is_deposit_required>
    <deposit_percent>${escapeXml(r.deposit_percent)}</deposit_percent>
    <commission_rate>${escapeXml(r.commission_rate)}</commission_rate>
    <status>${escapeXml(r.status)}</status>
    <created_at>${escapeXml(r.created_at)}</created_at>
    <updated_at>${escapeXml(r.updated_at)}</updated_at>
  </service>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<services>\n${itemsXml}\n</services>\n`;
  downloadBlob(
    xml,
    `${filePrefix}_${dayjs().format("YYYYMMDD_HHmm")}.xml`,
    "application/xml;charset=utf-8"
  );
}

export function downloadImportTemplate(format: "xlsx" | "json" | "xml", categories: IServiceCategory[]) {
  const firstCat = categories[0];
  const sampleData = [
    {
      name: "Cắt tóc Fade Cao Cấp (Mẫu)",
      category_id: firstCat?.id || 1,
      category_name: firstCat?.name || "Cắt tóc",
      price: 150000,
      duration_minutes: 45,
      description: "Cắt tạo kiểu Fade sắc nét kèm gội xả và vuốt sáp tạo form",
      image_url: "/img/hairstyles/1.jpg",
      is_deposit_required: false,
      deposit_percent: 0,
      commission_rate: 20,
      status: "ACTIVE" as const,
    },
    {
      name: "Combo Gội Massage Cổ Vai Gáy (Mẫu)",
      category_id: firstCat?.id || 1,
      category_name: firstCat?.name || "Gội & Thư giãn",
      price: 120000,
      duration_minutes: 40,
      description: "Gội đầu thảo dược thư giãn chuyên sâu cổ vai gáy",
      image_url: "/img/hairstyles/2.jpg",
      is_deposit_required: false,
      deposit_percent: 0,
      commission_rate: 15,
      status: "ACTIVE" as const,
    },
  ];

  if (format === "xlsx") {
    const excelRows = sampleData.map((r) => ({
      "Tên dịch vụ": r.name,
      "ID Danh mục": r.category_id,
      "Danh mục": r.category_name,
      "Giá (VND)": r.price,
      "Thời lượng (phút)": r.duration_minutes,
      "Mô tả": r.description,
      "Ảnh (URL)": r.image_url,
      "Đặt cọc": r.is_deposit_required ? "Có" : "Không",
      "% Đặt cọc": r.deposit_percent,
      "Hoa hồng (%)": r.commission_rate,
      "Trạng thái": r.status,
    }));
    const ws = XLSX.utils.json_to_sheet(excelRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "MauImportDichVu");
    XLSX.writeFile(wb, "Mau_Import_DichVu.xlsx");
    return;
  }

  if (format === "json") {
    downloadBlob(
      JSON.stringify(sampleData, null, 2),
      "Mau_Import_DichVu.json",
      "application/json;charset=utf-8"
    );
    return;
  }

  const xmlItems = sampleData
    .map(
      (r) => `  <service>
    <name>${escapeXml(r.name)}</name>
    <category_id>${escapeXml(r.category_id)}</category_id>
    <category_name>${escapeXml(r.category_name)}</category_name>
    <price>${escapeXml(r.price)}</price>
    <duration_minutes>${escapeXml(r.duration_minutes)}</duration_minutes>
    <description>${escapeXml(r.description)}</description>
    <image_url>${escapeXml(r.image_url)}</image_url>
    <is_deposit_required>${escapeXml(r.is_deposit_required)}</is_deposit_required>
    <deposit_percent>${escapeXml(r.deposit_percent)}</deposit_percent>
    <commission_rate>${escapeXml(r.commission_rate)}</commission_rate>
    <status>${escapeXml(r.status)}</status>
  </service>`
    )
    .join("\n");
  downloadBlob(
    `<?xml version="1.0" encoding="UTF-8"?>\n<services>\n${xmlItems}\n</services>\n`,
    "Mau_Import_DichVu.xml",
    "application/xml;charset=utf-8"
  );
}

function parseBool(val: unknown): boolean {
  if (typeof val === "boolean") return val;
  const s = String(val ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "có" || s === "co" || s === "yes";
}

function normalizeRawRow(raw: Record<string, any>, rowIndex: number): ParsedImportRow {
  // Hỗ trợ cả cột tiếng Việt (từ Excel xuất ra) lẫn key tiếng Anh (từ JSON / XML)
  const getVal = (...keys: string[]) => {
    for (const k of keys) {
      if (raw[k] !== undefined && raw[k] !== null && String(raw[k]).trim() !== "") {
        return raw[k];
      }
    }
    return undefined;
  };

  const name = String(getVal("name", "Tên dịch vụ", "ProductName", "ten_dich_vu", "TenDichVu") ?? "").trim();
  const priceRaw = getVal("price", "Giá (VND)", "Giá", "Price", "gia");
  const price = Number(String(priceRaw ?? "").replace(/[^\d.-]/g, ""));
  const durationRaw = getVal("duration_minutes", "Thời lượng (phút)", "Thời lượng", "duration", "thoi_luong");
  const duration = parseInt(String(durationRaw ?? "30"), 10);
  const categoryIdRaw = getVal("category_id", "ID Danh mục", "categoryId");
  const category_id = categoryIdRaw !== undefined ? parseInt(String(categoryIdRaw), 10) : null;
  const category_name = String(getVal("category_name", "Danh mục", "ProductType", "danh_muc") ?? "").trim();
  const description = String(getVal("description", "Mô tả", "Description", "mo_ta") ?? "").trim();
  const image_url = String(getVal("image_url", "Ảnh (URL)", "PathImage", "Ảnh", "image") ?? "").trim();
  const is_spa = parseBool(getVal("is_spa", "Spa"));
  const is_deposit_required = parseBool(getVal("is_deposit_required", "Đặt cọc", "Yêu cầu đặt cọc"));
  const deposit_percent = Number(getVal("deposit_percent", "% Đặt cọc") ?? 0) || 0;
  const commission_rate = Number(getVal("commission_rate", "Hoa hồng (%)", "commissionRate") ?? 0) || 0;
  const statusRaw = String(getVal("status", "Trạng thái") ?? "ACTIVE").trim().toUpperCase();
  const status: "ACTIVE" | "INACTIVE" =
    statusRaw === "INACTIVE" || statusRaw === "NGỪNG HOẠT ĐỘNG" ? "INACTIVE" : "ACTIVE";

  const errors: string[] = [];
  if (!name) errors.push("Thiếu tên dịch vụ");
  if (name.length > 100) errors.push("Tên vượt quá 100 ký tự");
  if (Number.isNaN(price) || price < 0) errors.push("Giá tiền không hợp lệ");

  return {
    _rowIndex: rowIndex,
    _valid: errors.length === 0,
    _error: errors.length > 0 ? errors.join("; ") : undefined,
    name,
    category_id: category_id && !Number.isNaN(category_id) ? category_id : null,
    category_name,
    description,
    duration_minutes: !Number.isNaN(duration) && duration > 0 ? duration : 30,
    price: !Number.isNaN(price) && price >= 0 ? price : 0,
    image_url,
    is_spa,
    is_deposit_required,
    deposit_percent: is_deposit_required ? Math.min(100, Math.max(1, deposit_percent || 30)) : 0,
    commission_rate: Math.min(100, Math.max(0, commission_rate)),
    status,
  };
}

export async function parseServiceImportFile(file: File): Promise<ParsedImportRow[]> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith(".json")) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.services)
      ? parsed.services
      : Array.isArray(parsed?.data)
      ? parsed.data
      : [];
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error("File JSON không chứa mảng dữ liệu hợp lệ");
    }
    return arr.map((item, idx) => normalizeRawRow(item, idx + 1));
  }

  if (lowerName.endsWith(".xml")) {
    const text = await file.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, "application/xml");
    if (xmlDoc.querySelector("parsererror")) {
      throw new Error("Cấu trúc file XML không hợp lệ");
    }
    let nodes = Array.from(xmlDoc.getElementsByTagName("service"));
    if (nodes.length === 0) nodes = Array.from(xmlDoc.getElementsByTagName("product"));
    if (nodes.length === 0) nodes = Array.from(xmlDoc.getElementsByTagName("item"));
    if (nodes.length === 0) {
      throw new Error("Không tìm thấy thẻ <service>, <product> hoặc <item> trong file XML");
    }
    return nodes.map((node, idx) => {
      const obj: Record<string, string> = {};
      Array.from(node.children).forEach((child) => {
        obj[child.tagName] = child.textContent?.trim() || "";
      });
      return normalizeRawRow(obj, idx + 1);
    });
  }

  if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls") || lowerName.endsWith(".csv")) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error("File Excel không có sheet nào");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });
    if (jsonRows.length === 0) {
      throw new Error("File Excel không có dữ liệu");
    }
    return jsonRows.map((row, idx) => normalizeRawRow(row, idx + 1));
  }

  throw new Error("Định dạng file không được hỗ trợ. Vui lòng chọn .xlsx, .xls, .json hoặc .xml");
}
