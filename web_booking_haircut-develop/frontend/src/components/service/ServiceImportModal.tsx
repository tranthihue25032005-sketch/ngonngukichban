import { useState } from "react";
import { Modal, Upload, Button, Table, Tag, Alert, Space, Checkbox, App } from "antd";
import { InboxOutlined, DownloadOutlined, CheckCircleOutlined, CloseCircleOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import type { IServiceCategory } from "../../types/service";
import {
  downloadImportTemplate,
  parseServiceImportFile,
  type ParsedImportRow,
} from "../../lib/serviceImportExport";
import type { IServiceImportItem } from "../../services/service.service";
import { formatVND } from "../../lib/helper";
import { useLanguage } from "../../contexts/LanguageContext";

const { Dragger } = Upload;

interface ServiceImportModalProps {
  open: boolean;
  categories: IServiceCategory[];
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirmImport: (payload: { items: IServiceImportItem[]; skipDuplicates: boolean }) => void;
}

export default function ServiceImportModal({
  open,
  categories,
  isSubmitting,
  onCancel,
  onConfirmImport,
}: ServiceImportModalProps) {
  const { message } = App.useApp();
  const { t } = useLanguage();
  const [rows, setRows] = useState<ParsedImportRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [skipDuplicates, setSkipDuplicates] = useState<boolean>(false);

  const validRows = rows.filter((r) => r._valid);
  const invalidRows = rows.filter((r) => !r._valid);

  const handleReset = () => {
    setRows([]);
    setFileName("");
  };

  const handleClose = () => {
    if (isSubmitting) return;
    handleReset();
    onCancel();
  };

  const handleFileBeforeUpload = async (file: File) => {
    try {
      const parsed = await parseServiceImportFile(file);
      setRows(parsed);
      setFileName(file.name);
      message.success(t(`Đã đọc ${parsed.length} dòng từ file "${file.name}"`, `Read ${parsed.length} rows from "${file.name}"`));
    } catch (err: any) {
      message.error(err?.message || t("Không thể đọc file Import!", "Could not read the import file!"));
    }
    return false;
  };

  const handleConfirm = () => {
    if (validRows.length === 0) {
      message.warning(t("Không có dòng hợp lệ nào để nhập!", "No valid rows to import!"));
      return;
    }
    const items: IServiceImportItem[] = validRows.map(({ _rowIndex, _valid, _error, ...rest }) => rest);
    onConfirmImport({ items, skipDuplicates });
  };

  const previewColumns: ColumnsType<ParsedImportRow> = [
    { title: t("Dòng", "Row"), dataIndex: "_rowIndex", width: 65, align: "center" },
    {
      title: t("Hợp lệ", "Status"),
      dataIndex: "_valid",
      width: 110,
      align: "center",
      render: (valid: boolean, record) =>
        valid ? (
          <Tag icon={<CheckCircleOutlined />} color="green">
            {t("Hợp lệ", "Valid")}
          </Tag>
        ) : (
          <Tag icon={<CloseCircleOutlined />} color="red" title={record._error}>
            {t("Lỗi", "Error")}
          </Tag>
        ),
    },
    { title: t("Tên dịch vụ", "Service name"), dataIndex: "name", ellipsis: true },
    {
      title: t("Danh mục", "Category"),
      key: "category",
      width: 140,
      render: (_, r) => r.category_name || (r.category_id ? `ID #${r.category_id}` : t("Mặc định", "Default")),
    },
    {
      title: t("Giá", "Price"),
      dataIndex: "price",
      width: 120,
      align: "right",
      render: (v: number) => formatVND(v),
    },
    {
      title: t("Thời lượng", "Duration"),
      dataIndex: "duration_minutes",
      width: 95,
      align: "center",
      render: (v: number) => `${v} ${t("phút", "min")}`,
    },
    {
      title: t("Ghi chú lỗi", "Error note"),
      dataIndex: "_error",
      width: 160,
      render: (err?: string) => (err ? <span className="text-red-500 text-xs">{err}</span> : "—"),
    },
  ];

  return (
    <Modal
      title={t("Import dữ liệu dịch vụ (Excel / JSON / XML)", "Import services (Excel / JSON / XML)")}
      open={open}
      onCancel={handleClose}
      width={840}
      destroyOnHidden
      footer={
        <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
          <Checkbox
            checked={skipDuplicates}
            onChange={(e) => setSkipDuplicates(e.target.checked)}
          >
            {t('Bỏ qua dòng trùng tên (nếu bỏ tích sẽ tự thêm hậu tố "(Import)")', 'Skip duplicate names (if unchecked, "(Import)" suffix will be appended)')}
          </Checkbox>
          <Space>
            {rows.length > 0 && (
              <Button onClick={handleReset} disabled={isSubmitting}>
                {t("Chọn file khác", "Choose another file")}
              </Button>
            )}
            <Button onClick={handleClose} disabled={isSubmitting}>
              {t("Hủy", "Cancel")}
            </Button>
            <Button
              type="primary"
              loading={isSubmitting}
              disabled={validRows.length === 0}
              onClick={handleConfirm}
            >
              {t(`Xác nhận Import (${validRows.length} bản ghi)`, `Confirm Import (${validRows.length} records)`)}
            </Button>
          </Space>
        </div>
      }
    >
      <div className="flex flex-col gap-4 mt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
          <span className="text-xs text-blue-800">
            {t("Hỗ trợ định dạng:", "Supported formats:")} <strong>.xlsx, .xls, .json, .xml</strong>. {t("Bạn có thể tải file mẫu chuẩn tại đây:", "Download standard templates here:")}
          </span>
          <Space size="small">
            <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadImportTemplate("xlsx", categories)}>
              {t("Mẫu Excel", "Excel template")}
            </Button>
            <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadImportTemplate("json", categories)}>
              {t("Mẫu JSON", "JSON template")}
            </Button>
            <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadImportTemplate("xml", categories)}>
              {t("Mẫu XML", "XML template")}
            </Button>
          </Space>
        </div>

        <Dragger
          accept=".xlsx,.xls,.json,.xml,.csv"
          multiple={false}
          showUploadList={false}
          beforeUpload={handleFileBeforeUpload}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">
            {fileName
              ? t(`Đã chọn file: ${fileName}`, `Selected file: ${fileName}`)
              : t("Nhấn hoặc kéo thả file Excel (.xlsx), JSON (.json), XML (.xml) vào đây", "Click or drag & drop an Excel (.xlsx), JSON (.json), or XML (.xml) file here")}
          </p>
          <p className="ant-upload-hint">
            {t("Hệ thống sẽ đọc và hiển thị bảng xem trước để bạn kiểm tra trước khi lưu vào Database.", "The system will parse and preview rows so you can review them before saving to the database.")}
          </p>
        </Dragger>

        {rows.length > 0 && (
          <>
            <Alert
              type={invalidRows.length > 0 ? "warning" : "success"}
              showIcon
              message={t(
                `Tổng ${rows.length} dòng đọc được: ${validRows.length} hợp lệ, ${invalidRows.length} dòng lỗi (sẽ tự động bỏ qua).`,
                `Total ${rows.length} rows read: ${validRows.length} valid, ${invalidRows.length} invalid (will be skipped).`
              )}
            />
            <Table
              rowKey="_rowIndex"
              size="small"
              columns={previewColumns}
              dataSource={rows}
              pagination={{ pageSize: 5 }}
              scroll={{ x: 680 }}
            />
          </>
        )}
      </div>
    </Modal>
  );
}
