import { useEffect, useMemo, useState } from "react";
import {
  App,
  Button,
  Checkbox,
  Divider,
  Dropdown,
  Image as AntImage,
  Input,
  Modal,
  Popconfirm,
  Popover,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  type MenuProps,
} from "antd";
import {
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  CodeOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  ReloadOutlined,
  SearchOutlined,
  SettingOutlined,
  SyncOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import {
  useBulkCloneServices,
  useBulkDeleteServices,
  useBulkImportServices,
  useCloneService,
  useCreateService,
  useDeleteService,
  useReindexServices,
  useSearchServices,
  useServices,
  useUpdateService,
} from "../../../hooks/useService";
import type { IServiceSearchHit } from "../../../services/service.service";
import { useServiceCategories } from "../../../hooks/useServiceCategory";
import type { IService, IServiceCategory, ServiceFormValues } from "../../../types/service";
import { SERVICE_STATUS_ACTIVE } from "../../../lib/constants";
import ServiceFormModal from "../../../components/service/ServiceFormModal";
import ServiceDetailModal from "../../../components/service/ServiceDetailModal";
import ServiceImportModal from "../../../components/service/ServiceImportModal";
import { formatVND } from "../../../lib/helper";
import {
  downloadImportTemplate,
  exportServicesToExcel,
  exportServicesToJson,
  exportServicesToXml,
} from "../../../lib/serviceImportExport";
import { useLanguage } from "../../../contexts/LanguageContext";

const COLUMN_STORAGE_KEY = "admin_services_visible_columns_v1";

const DEFAULT_VISIBLE_KEYS = [
  "stt",
  "image_url",
  "name",
  "category_id",
  "price",
  "duration_minutes",
  "status",
];

// Tô sáng từ khóa khớp từ Meilisearch (<mark>...</mark>) an toàn bằng JSX
function renderHighlightedText(formatted?: string, fallback?: string) {
  const source = formatted || fallback || "";
  if (!source.includes("<mark>")) return source;
  const parts = source.split(/(<mark>.*?<\/mark>)/g);
  return parts.map((part, i) => {
    if (part.startsWith("<mark>") && part.endsWith("</mark>")) {
      return (
        <mark key={i} className="bg-amber-200 text-gray-900 px-0.5 rounded font-semibold">
          {part.slice(6, -7)}
        </mark>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function ServiceListPage() {
  const { t } = useLanguage();
  const { message, modal } = App.useApp();
  const { data: services = [], isLoading } = useServices();
  const { data: categories = [] } = useServiceCategories();

  const allToggleableColumns = useMemo(
    () => [
      { key: "stt", label: t("STT", "No."), defaultVisible: true },
      { key: "id", label: t("Mã ID", "ID"), defaultVisible: false },
      { key: "image_url", label: t("Ảnh", "Image"), defaultVisible: true },
      { key: "name", label: t("Tên dịch vụ", "Service Name"), defaultVisible: true },
      { key: "category_id", label: t("Danh mục", "Category"), defaultVisible: true },
      { key: "price", label: t("Giá", "Price"), defaultVisible: true },
      { key: "duration_minutes", label: t("Thời lượng", "Duration"), defaultVisible: true },
      { key: "commission_rate", label: t("Hoa hồng (%)", "Commission (%)"), defaultVisible: false },
      { key: "description", label: t("Mô tả", "Description"), defaultVisible: false },
      { key: "created_at", label: t("Ngày tạo", "Created At"), defaultVisible: false },
      { key: "updated_at", label: t("Ngày cập nhật", "Updated At"), defaultVisible: false },
      { key: "status", label: t("Trạng thái", "Status"), defaultVisible: true },
    ],
    [t]
  );

  const shortcutItems = useMemo(
    () => [
      { keys: "Alt + N", desc: t("Mở form Thêm mới dịch vụ", "Open Add New Service form") },
      { keys: "Alt + S", desc: t("Lưu nhanh khi đang mở form Thêm mới / Cập nhật", "Quick save while Add / Edit form is open") },
      { keys: "Alt + E", desc: t("Cập nhật (Sửa) bản ghi đầu tiên đang tích chọn", "Edit the first selected record") },
      { keys: "Alt + V", desc: t("Xem chi tiết bản ghi đầu tiên đang tích chọn", "View details of the first selected record") },
      { keys: "Alt + C", desc: t("Sao chép 1 hoặc nhiều bản ghi đang tích chọn", "Duplicate 1 or more selected records") },
      { keys: "Alt + D", desc: t("Xóa 1 hoặc nhiều bản ghi đang tích chọn", "Delete 1 or more selected records") },
      { keys: "Alt + I", desc: t("Mở hộp thoại Import (Excel / JSON / XML)", "Open Import dialog (Excel / JSON / XML)") },
      { keys: "Alt + X", desc: t("Xuất nhanh ra file Excel (.xlsx)", "Quick export to Excel file (.xlsx)") },
      { keys: "Alt + K", desc: t("Bật / tắt cấu hình ẩn hiện cột Table", "Toggle table column visibility settings") },
      { keys: "Alt + H", desc: t("Bật / tắt bảng hướng dẫn phím tắt này", "Toggle this keyboard shortcuts guide") },
      { keys: "Esc", desc: t("Đóng hộp thoại (Modal / Popover) đang mở", "Close the currently open dialog (Modal / Popover)") },
    ],
    [t]
  );

  // State CRUD & Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<IService | null>(null);
  const [detailService, setDetailService] = useState<IService | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isShortcutHelpOpen, setIsShortcutHelpOpen] = useState(false);
  const [isColumnPopoverOpen, setIsColumnPopoverOpen] = useState(false);

  // State tìm kiếm (Meilisearch debounced), lọc, phân trang (10 - 15 dòng/trang)
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>();
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchText]);

  const isMeiliSearchActive = debouncedSearch.length > 0;
  const {
    data: searchResult,
    isFetching: isSearching,
  } = useSearchServices(
    {
      q: debouncedSearch,
      category_id: categoryFilter,
      status: statusFilter,
      limit: 200,
    },
    isMeiliSearchActive
  );
  const reindexMutation = useReindexServices();

  // State Checkbox chọn nhiều bản ghi
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // State Cấu hình ẩn / hiện cột (lưu localStorage)
  const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(COLUMN_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return DEFAULT_VISIBLE_KEYS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(visibleColumnKeys));
    } catch {
      // ignore storage error
    }
  }, [visibleColumnKeys]);

  const categoryMap = useMemo(() => {
    const map = new Map<number, IServiceCategory>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filteredServices: IServiceSearchHit[] = useMemo(() => {
    if (isMeiliSearchActive) {
      return searchResult?.services || [];
    }
    return services.filter((s) => {
      if (categoryFilter && s.category_id !== categoryFilter) return false;
      if (statusFilter && s.status !== statusFilter) return false;
      return true;
    });
  }, [isMeiliSearchActive, searchResult, services, categoryFilter, statusFilter]);

  const selectedServices = useMemo(() => {
    const keySet = new Set(selectedRowKeys.map(Number));
    return services.filter((s) => keySet.has(Number(s.id)));
  }, [services, selectedRowKeys]);

  // Handlers Modal
  const handleOpenCreate = () => {
    setSelectedService(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (service: IService) => {
    setSelectedService(service);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setSelectedService(null);
  };

  // Mutations
  const createMutation = useCreateService(handleCloseForm);
  const updateMutation = useUpdateService(handleCloseForm);
  const deleteMutation = useDeleteService(() => setSelectedRowKeys([]));
  const bulkDeleteMutation = useBulkDeleteServices(() => setSelectedRowKeys([]));
  const cloneMutation = useCloneService();
  const bulkCloneMutation = useBulkCloneServices(() => setSelectedRowKeys([]));
  const bulkImportMutation = useBulkImportServices(() => setIsImportOpen(false));

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleCloseIfNotSubmitting = () => {
    if (isSubmitting) return;
    handleCloseForm();
  };

  const handleSubmit = (values: ServiceFormValues) => {
    const payload = {
      ...values,
      deposit_percent: values.is_deposit_required ? values.deposit_percent : 0,
    };

    if (selectedService) {
      updateMutation.mutate({
        id: selectedService.id,
        payload: payload as Partial<IService>,
      });
    } else {
      createMutation.mutate(payload as Omit<IService, "id">);
    }
  };

  const handleDeleteOne = (id: number) => {
    deleteMutation.mutate(id);
  };

  const handleBulkDelete = () => {
    const ids = selectedRowKeys.map(Number);
    if (ids.length === 0) {
      message.warning(t("Vui lòng tích chọn ít nhất 1 bản ghi để xóa!", "Please select at least 1 record to delete!"));
      return;
    }
    modal.confirm({
      title: t(
        `Xác nhận xóa ${ids.length} dịch vụ đã chọn?`,
        `Confirm deleting ${ids.length} selected ${ids.length === 1 ? "service" : "services"}?`
      ),
      content: t(
        "Các dịch vụ chưa từng có lịch đặt hẹn sẽ bị xóa vĩnh viễn khỏi bảng; dịch vụ đã có lịch sử đặt hẹn sẽ được chuyển sang trạng thái Ngừng hoạt động để bảo toàn dữ liệu hóa đơn.",
        "Services with no booking history will be permanently deleted; services with existing bookings will be set to Inactive to preserve invoice records."
      ),
      okText: t(
        `Xóa ${ids.length} bản ghi`,
        `Delete ${ids.length} ${ids.length === 1 ? "record" : "records"}`
      ),
      cancelText: t("Hủy", "Cancel"),
      okButtonProps: { danger: true },
      onOk: () => bulkDeleteMutation.mutate(ids),
    });
  };

  const handleCloneOne = (service: IService) => {
    cloneMutation.mutate(service.id);
  };

  const handleBulkClone = () => {
    const ids = selectedRowKeys.map(Number);
    if (ids.length === 0) {
      message.warning(t("Vui lòng tích chọn ít nhất 1 bản ghi để sao chép!", "Please select at least 1 record to duplicate!"));
      return;
    }
    if (ids.length === 1) {
      cloneMutation.mutate(ids[0]);
    } else {
      bulkCloneMutation.mutate(ids);
    }
  };

  const getDataToExport = () => {
    if (selectedServices.length > 0) return selectedServices;
    return filteredServices;
  };

  const handleExport = (format: "xlsx" | "json" | "xml") => {
    const data = getDataToExport();
    if (data.length === 0) {
      message.warning(t("Không có dữ liệu để xuất!", "No data available to export!"));
      return;
    }
    const prefix = selectedServices.length > 0 ? "DichVuDaChon" : "DanhSachDichVu";
    if (format === "xlsx") {
      exportServicesToExcel(data, categoryMap, prefix);
      message.success(
        t(
          `Đã xuất ${data.length} bản ghi ra file Excel (.xlsx)`,
          `Exported ${data.length} ${data.length === 1 ? "record" : "records"} to Excel (.xlsx)`
        )
      );
    } else if (format === "json") {
      exportServicesToJson(data, categoryMap, prefix);
      message.success(
        t(
          `Đã xuất ${data.length} bản ghi ra file JSON (.json)`,
          `Exported ${data.length} ${data.length === 1 ? "record" : "records"} to JSON (.json)`
        )
      );
    } else {
      exportServicesToXml(data, categoryMap, prefix);
      message.success(
        t(
          `Đã xuất ${data.length} bản ghi ra file XML (.xml)`,
          `Exported ${data.length} ${data.length === 1 ? "record" : "records"} to XML (.xml)`
        )
      );
    }
  };

  // Mục 11: Hệ thống Phím tắt CRUD (Alt + N / S / E / V / C / D / I / X / K / H)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      // Khi đang mở Modal Thêm/Sửa: Alt+S do ServiceFormModal xử lý, chỉ cho phép Alt+H xem trợ giúp
      if (isFormOpen && e.code !== "KeyH") return;
      if (isImportOpen && e.code !== "KeyH") return;

      switch (e.code) {
        case "KeyN":
          e.preventDefault();
          handleOpenCreate();
          break;
        case "KeyH":
          e.preventDefault();
          setIsShortcutHelpOpen((prev) => !prev);
          break;
        case "KeyK":
          e.preventDefault();
          setIsColumnPopoverOpen((prev) => !prev);
          break;
        case "KeyI":
          e.preventDefault();
          setIsImportOpen(true);
          break;
        case "KeyX":
          e.preventDefault();
          handleExport("xlsx");
          break;
        case "KeyE":
          e.preventDefault();
          if (selectedServices.length === 0) {
            message.info(
              t(
                "Tích chọn 1 dòng từ ô Checkbox rồi bấm Alt + E để sửa nhanh!",
                "Select a row via Checkbox, then press Alt + E to quick edit!"
              )
            );
          } else {
            handleOpenEdit(selectedServices[0]);
          }
          break;
        case "KeyV":
          e.preventDefault();
          if (selectedServices.length === 0) {
            message.info(
              t(
                "Tích chọn 1 dòng từ ô Checkbox rồi bấm Alt + V để xem chi tiết!",
                "Select a row via Checkbox, then press Alt + V to view details!"
              )
            );
          } else {
            setDetailService(selectedServices[0]);
          }
          break;
        case "KeyC":
          e.preventDefault();
          handleBulkClone();
          break;
        case "KeyD":
          e.preventDefault();
          handleBulkDelete();
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFormOpen, isImportOpen, selectedServices, selectedRowKeys, filteredServices, categoryMap, t]);

  // Menu Dropdown Export đa định dạng (Excel / JSON / XML / Mẫu)
  const exportMenuItems: MenuProps["items"] = [
    {
      key: "xlsx",
      icon: <FileExcelOutlined style={{ color: "#16a34a" }} />,
      label: t(
        `Xuất Excel (.xlsx)${selectedServices.length > 0 ? ` (${selectedServices.length} dòng chọn)` : ""}`,
        `Export Excel (.xlsx)${selectedServices.length > 0 ? ` (${selectedServices.length} selected)` : ""}`
      ),
      onClick: () => handleExport("xlsx"),
    },
    {
      key: "json",
      icon: <CodeOutlined style={{ color: "#2563eb" }} />,
      label: t(
        `Xuất JSON (.json)${selectedServices.length > 0 ? ` (${selectedServices.length} dòng chọn)` : ""}`,
        `Export JSON (.json)${selectedServices.length > 0 ? ` (${selectedServices.length} selected)` : ""}`
      ),
      onClick: () => handleExport("json"),
    },
    {
      key: "xml",
      icon: <FileTextOutlined style={{ color: "#d97706" }} />,
      label: t(
        `Xuất XML (.xml)${selectedServices.length > 0 ? ` (${selectedServices.length} dòng chọn)` : ""}`,
        `Export XML (.xml)${selectedServices.length > 0 ? ` (${selectedServices.length} selected)` : ""}`
      ),
      onClick: () => handleExport("xml"),
    },
    { type: "divider" },
    {
      key: "template_xlsx",
      icon: <DownloadOutlined />,
      label: t("Tải file mẫu Import (.xlsx)", "Download Import Template (.xlsx)"),
      onClick: () => downloadImportTemplate("xlsx", categories),
    },
  ];

  // Nội dung Popover cấu hình ẩn / hiện cột (Mục 10)
  const columnSelectorContent = (
    <div style={{ width: 220 }}>
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-100">
        <span className="font-semibold text-xs text-gray-700">{t("Hiển thị cột bảng", "Table columns")}</span>
        <Space size={4}>
          <Button
            type="link"
            size="small"
            className="p-0 text-xs"
            onClick={() => setVisibleColumnKeys(allToggleableColumns.map((c) => c.key))}
          >
            {t("Tất cả", "All")}
          </Button>
          <Divider type="vertical" className="m-0" />
          <Button
            type="link"
            size="small"
            className="p-0 text-xs"
            onClick={() => setVisibleColumnKeys(DEFAULT_VISIBLE_KEYS)}
          >
            {t("Mặc định", "Default")}
          </Button>
        </Space>
      </div>
      <Checkbox.Group
        value={visibleColumnKeys}
        onChange={(checked) => {
          if (checked.length === 0) {
            message.warning(t("Cần giữ hiển thị ít nhất 1 cột!", "At least 1 column must remain visible!"));
            return;
          }
          setVisibleColumnKeys(checked as string[]);
        }}
        className="flex flex-col gap-1.5"
      >
        {allToggleableColumns.map((col) => (
          <Checkbox key={col.key} value={col.key}>
            <span className="text-sm text-gray-700">{col.label}</span>
          </Checkbox>
        ))}
      </Checkbox.Group>
    </div>
  );

  // Danh sách toàn bộ cột có thể bật/tắt
  const allColumns: ColumnsType<IServiceSearchHit> = [
    {
      title: t("STT", "No."),
      key: "stt",
      width: 65,
      align: "center",
      render: (_, __, index) => (
        <span className="font-medium text-gray-500">
          {(currentPage - 1) * pageSize + index + 1}
        </span>
      ),
    },
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 75,
      align: "center",
      sorter: (a, b) => a.id - b.id,
      render: (id: number) => <Tag color="default">#{id}</Tag>,
    },
    {
      title: t("Ảnh", "Image"),
      dataIndex: "image_url",
      key: "image_url",
      width: 80,
      align: "center",
      render: (url?: string) =>
        url ? (
          <AntImage
            src={url}
            alt=""
            width={48}
            height={48}
            style={{ objectFit: "cover", borderRadius: 6 }}
            fallback="https://via.placeholder.com/48?text=No+Img"
          />
        ) : (
          <div
            className="bg-gray-100 rounded-md text-gray-400 flex items-center justify-center mx-auto"
            style={{ width: 48, height: 48 }}
          >
            —
          </div>
        ),
    },
    {
      title: t("Tên dịch vụ", "Service Name"),
      dataIndex: "name",
      key: "name",
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (name: string, record) => (
        <button
          type="button"
          onClick={() => setDetailService(record)}
          className="text-left font-semibold text-gray-800 hover:text-blue-600 bg-transparent border-0 p-0 cursor-pointer"
        >
          {renderHighlightedText(record._formatted?.name, name)}
        </button>
      ),
    },
    {
      title: t("Danh mục", "Category"),
      dataIndex: "category_id",
      key: "category_id",
      width: 145,
      render: (id: number) =>
        categoryMap.get(id)?.name ?? <Tag color="red">{t("Không xác định", "Unknown")}</Tag>,
    },
    {
      title: t("Giá", "Price"),
      dataIndex: "price",
      key: "price",
      align: "right",
      width: 125,
      render: (v: number) => <span className="text-primary fw-semibold">{formatVND(v)}</span>,
      sorter: (a, b) => Number(a.price) - Number(b.price),
    },
    {
      title: t("Thời lượng", "Duration"),
      dataIndex: "duration_minutes",
      key: "duration_minutes",
      align: "center",
      width: 105,
      sorter: (a, b) => Number(a.duration_minutes) - Number(b.duration_minutes),
      render: (v: number) => <Tag color="blue">{t(`${v} phút`, `${v} min`)}</Tag>,
    },
    {
      title: t("Hoa hồng", "Commission"),
      dataIndex: "commission_rate",
      key: "commission_rate",
      align: "center",
      width: 100,
      render: (v?: number) => <span>{v ?? 0}%</span>,
    },
    {
      title: t("Mô tả", "Description"),
      dataIndex: "description",
      key: "description",
      width: 220,
      ellipsis: true,
      render: (desc?: string, record?: IServiceSearchHit) =>
        desc ? renderHighlightedText(record?._formatted?.description, desc) : <span className="text-gray-400">—</span>,
    },
    {
      title: t("Ngày tạo", "Created At"),
      dataIndex: "created_at",
      key: "created_at",
      width: 145,
      align: "center",
      render: (val?: string) => (val ? dayjs(val).format("DD/MM/YYYY HH:mm") : "—"),
    },
    {
      title: t("Ngày cập nhật", "Updated At"),
      dataIndex: "updated_at",
      key: "updated_at",
      width: 145,
      align: "center",
      render: (val?: string) => (val ? dayjs(val).format("DD/MM/YYYY HH:mm") : "—"),
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      key: "status",
      align: "center",
      width: 125,
      render: (s: string) =>
        s === SERVICE_STATUS_ACTIVE ? (
          <Tag color="green">{t("Hoạt động", "Active")}</Tag>
        ) : (
          <Tag color="red">{t("Ngừng hoạt động", "Inactive")}</Tag>
        ),
    },
    {
      title: t("Hành động", "Actions"),
      key: "actions",
      width: 175,
      fixed: "right",
      align: "center",
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title={t("Xem chi tiết", "View details")}>
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => setDetailService(record)}
              className="text-gray-600 hover:text-blue-600"
            />
          </Tooltip>
          <Tooltip title={t("Chỉnh sửa", "Edit")}>
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleOpenEdit(record)}
              className="text-blue-600 hover:text-blue-800"
            />
          </Tooltip>
          <Tooltip title={t("Sao chép 1 bản ghi", "Duplicate record")}>
            <Button
              type="text"
              icon={<CopyOutlined />}
              loading={cloneMutation.isPending && cloneMutation.variables === record.id}
              onClick={() => handleCloneOne(record)}
              className="text-amber-600 hover:text-amber-800"
            />
          </Tooltip>
          <Popconfirm
            title={t("Xóa dịch vụ này?", "Delete this service?")}
            description={t(
              "Nếu dịch vụ chưa có đơn đặt hẹn sẽ xóa vĩnh viễn; ngược lại sẽ chuyển sang Ngừng hoạt động.",
              "If this service has no bookings, it will be permanently deleted; otherwise it will be set to Inactive."
            )}
            onConfirm={() => handleDeleteOne(record.id)}
            okText={t("Xác nhận xóa", "Confirm delete")}
            cancelText={t("Hủy", "Cancel")}
            okButtonProps={{ danger: true }}
          >
            <Tooltip title={t("Xóa bản ghi", "Delete record")}>
              <Button type="text" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
          {record.status === "INACTIVE" && (
            <Popconfirm
              title={t("Kích hoạt lại dịch vụ này?", "Reactivate this service?")}
              onConfirm={() =>
                updateMutation.mutate({ id: record.id, payload: { status: "ACTIVE" } })
              }
              okText={t("Kích hoạt", "Activate")}
              cancelText={t("Hủy", "Cancel")}
            >
              <Tooltip title={t("Kích hoạt lại", "Reactivate")}>
                <Button
                  type="text"
                  icon={<ReloadOutlined />}
                  className="text-green-600 hover:text-green-800"
                />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const displayedColumns = useMemo(() => {
    const visibleSet = new Set(visibleColumnKeys);
    return allColumns.filter((col) => {
      const key = String(col.key || "");
      if (key === "actions") return true;
      return visibleSet.has(key);
    });
  }, [visibleColumnKeys, allColumns]);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <h2 className="font-semibold text-xl text-gray-800 m-0">{t("Quản lý dịch vụ", "Service Management")}</h2>
          <p className="text-gray-500 text-sm mt-1 mb-0">
            {t("Quản lý danh sách, bảng giá và cấu hình các dịch vụ của tiệm", "Manage the barbershop's service list, pricing, and configuration")}
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
          <Tooltip title={t("Nhập dữ liệu từ Excel / JSON / XML (Alt + I)", "Import data from Excel / JSON / XML (Alt + I)")}>
            <Button
              icon={<UploadOutlined />}
              onClick={() => setIsImportOpen(true)}
              className="h-9 px-3.5 rounded-lg"
            >
              Import
            </Button>
          </Tooltip>
          <Dropdown menu={{ items: exportMenuItems }} placement="bottomRight">
            <Button icon={<DownloadOutlined />} className="h-9 px-3.5 rounded-lg">
              {t("Xuất dữ liệu", "Export Data")}
            </Button>
          </Dropdown>
          <Tooltip title={t("Thêm dịch vụ mới (Alt + N)", "Add new service (Alt + N)")}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenCreate}
              className="h-9 px-4 rounded-lg font-medium"
            >
              {t("Thêm dịch vụ", "Add Service")}
            </Button>
          </Tooltip>
        </div>
      </div>

      {/* Bộ lọc tìm kiếm Meilisearch & Tiện ích bảng - luôn thẳng 1 hàng */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3.5 mb-4">
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
          <div className="flex-1 min-w-[200px]">
            <Input
              placeholder={t(
                "Tìm dịch vụ...",
                "Search services..."
              )}
              prefix={<SearchOutlined className="text-gray-400" />}
              allowClear
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setCurrentPage(1);
              }}
              style={{ height: 36 }}
              className="w-full rounded-lg"
            />
          </div>
          <Select
            placeholder={t("Danh mục", "Category")}
            allowClear
            value={categoryFilter}
            onChange={(v) => {
              setCategoryFilter(v);
              setCurrentPage(1);
            }}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            style={{ width: 150, height: 36 }}
            className="shrink-0"
          />
          <Select
            placeholder={t("Trạng thái", "Status")}
            allowClear
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setCurrentPage(1);
            }}
            options={[
              { value: "ACTIVE", label: t("Hoạt động", "Active") },
              { value: "INACTIVE", label: t("Ngừng hoạt động", "Inactive") },
            ]}
            style={{ width: 145, height: 36 }}
            className="shrink-0"
          />
          {(searchText || categoryFilter || statusFilter) && (
            <Tooltip title={t("Đặt lại bộ lọc", "Reset filters")}>
              <Button
                icon={<ReloadOutlined />}
                style={{ height: 36 }}
                className="rounded-lg shrink-0"
                onClick={() => {
                  setSearchText("");
                  setDebouncedSearch("");
                  setCategoryFilter(undefined);
                  setStatusFilter(undefined);
                  setCurrentPage(1);
                }}
              />
            </Tooltip>
          )}
          <Popover
            content={columnSelectorContent}
            trigger="click"
            placement="bottomRight"
            open={isColumnPopoverOpen}
            onOpenChange={setIsColumnPopoverOpen}
          >
            <Tooltip title={t("Cấu hình ẩn / hiện cột bảng (Alt + K)", "Configure table column visibility (Alt + K)")}>
              <Button icon={<SettingOutlined />} style={{ height: 36 }} className="rounded-lg shrink-0">
                {t("Cột", "Columns")} ({visibleColumnKeys.length}/{allToggleableColumns.length})
              </Button>
            </Tooltip>
          </Popover>
          <Tooltip title={t("Đồng bộ lại toàn bộ dịch vụ vào Meilisearch Index", "Re-sync all services to Meilisearch Index")}>
            <Button
              icon={<SyncOutlined spin={reindexMutation.isPending} />}
              loading={reindexMutation.isPending}
              onClick={() => reindexMutation.mutate()}
              style={{ height: 36 }}
              className="rounded-lg shrink-0"
            >
              {t("Đồng bộ", "Sync")}
            </Button>
          </Tooltip>
          <Tooltip title={t("Xem danh sách phím tắt CRUD (Alt + H)", "View CRUD keyboard shortcuts (Alt + H)")}>
            <Button
              icon={<QuestionCircleOutlined />}
              onClick={() => setIsShortcutHelpOpen(true)}
              style={{ height: 36 }}
              className="rounded-lg shrink-0"
            >
              {t("Phím tắt", "Shortcuts")}
            </Button>
          </Tooltip>
        </div>

        {isMeiliSearchActive && searchResult?.meta && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <span>
              {t("Tìm thấy", "Found")} <strong>{searchResult.meta.total}</strong>{" "}
              {t("kết quả cho từ khóa", searchResult.meta.total === 1 ? "result for" : "results for")}{" "}
              <strong>&quot;{searchResult.meta.query}&quot;</strong>
            </span>
          </div>
        )}

        {/* Thanh thao tác hàng loạt khi tích Checkbox */}
        {selectedRowKeys.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-blue-50/70 px-3 py-2 rounded-lg">
            <div className="text-sm text-blue-800">
              {t("Đã tích chọn", "Selected")} <strong>{selectedRowKeys.length}</strong>{" "}
              {t("bản ghi", selectedRowKeys.length === 1 ? "record" : "records")}
              <Button
                type="link"
                size="small"
                onClick={() => setSelectedRowKeys([])}
                className="ml-2"
              >
                {t("Bỏ chọn", "Clear selection")}
              </Button>
            </div>
            <Space wrap>
              {selectedRowKeys.length === 1 && (
                <>
                  <Button
                    size="small"
                    icon={<EyeOutlined />}
                    onClick={() => setDetailService(selectedServices[0])}
                  >
                    {t("Xem chi tiết (Alt+V)", "View Details (Alt+V)")}
                  </Button>
                  <Button
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => handleOpenEdit(selectedServices[0])}
                  >
                    {t("Cập nhật (Alt+E)", "Edit (Alt+E)")}
                  </Button>
                </>
              )}
              <Button
                size="small"
                icon={<CopyOutlined />}
                loading={bulkCloneMutation.isPending || cloneMutation.isPending}
                onClick={handleBulkClone}
              >
                {t(
                  `Sao chép (${selectedRowKeys.length}) (Alt+C)`,
                  `Duplicate (${selectedRowKeys.length}) (Alt+C)`
                )}
              </Button>
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
                loading={bulkDeleteMutation.isPending}
                onClick={handleBulkDelete}
              >
                {t(
                  `Xóa đã chọn (${selectedRowKeys.length}) (Alt+D)`,
                  `Delete Selected (${selectedRowKeys.length}) (Alt+D)`
                )}
              </Button>
            </Space>
          </div>
        )}
      </div>

      {/* Bảng dữ liệu có Checkbox chọn nhiều & Phân trang 10 - 15 mục/trang */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <Table
          rowKey="id"
          loading={isLoading || (isMeiliSearchActive && isSearching)}
          columns={displayedColumns}
          dataSource={filteredServices}
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys),
            preserveSelectedRowKeys: true,
          }}
          pagination={{
            current: currentPage,
            pageSize,
            showSizeChanger: true,
            pageSizeOptions: ["10", "12", "15"],
            showTotal: (total, range) =>
              t(
                `${range[0]}-${range[1]} / Tổng ${total} dịch vụ`,
                `${range[0]}-${range[1]} of ${total} ${total === 1 ? "service" : "services"}`
              ),
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            },
          }}
          locale={{ emptyText: t("Chưa có dịch vụ nào", "No services yet") }}
          scroll={{ x: 960 }}
        />
      </div>

      {/* Modal Thêm mới / Cập nhật (hỗ trợ Alt+S) */}
      <ServiceFormModal
        key={selectedService?.id ?? "new"}
        mode={selectedService ? "edit" : "create"}
        initialValues={selectedService ?? undefined}
        categories={categories}
        isOpen={isFormOpen}
        isSubmitting={isSubmitting}
        onCancel={handleCloseIfNotSubmitting}
        onSubmit={handleSubmit}
      />

      {/* Modal Xem chi tiết (Mục 4) */}
      <ServiceDetailModal
        service={detailService}
        category={detailService ? categoryMap.get(detailService.category_id) : undefined}
        open={Boolean(detailService)}
        onClose={() => setDetailService(null)}
        onEdit={(s) => handleOpenEdit(s)}
        onClone={(s) => handleCloneOne(s)}
      />

      {/* Modal Import Excel / JSON / XML (Mục 9) */}
      <ServiceImportModal
        open={isImportOpen}
        categories={categories}
        isSubmitting={bulkImportMutation.isPending}
        onCancel={() => setIsImportOpen(false)}
        onConfirmImport={(payload) => bulkImportMutation.mutate(payload)}
      />

      {/* Modal Hướng dẫn Phím tắt CRUD (Mục 11 - Alt+H) */}
      <Modal
        title={t("Danh sách phím tắt CRUD nhanh (Quản lý dịch vụ)", "Quick CRUD Keyboard Shortcuts (Service Management)")}
        open={isShortcutHelpOpen}
        onCancel={() => setIsShortcutHelpOpen(false)}
        footer={
          <Button type="primary" onClick={() => setIsShortcutHelpOpen(false)}>
            {t("Đã hiểu (Esc)", "Got it (Esc)")}
          </Button>
        }
        width={520}
      >
        <div className="mt-3 flex flex-col gap-2">
          {shortcutItems.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between py-2 px-3 rounded-lg bg-gray-50 border border-gray-100"
            >
              <span className="text-sm text-gray-700">{item.desc}</span>
              <Tag color="geekblue" className="font-mono font-semibold m-0">
                {item.keys}
              </Tag>
            </div>
          ))}
        </div>
      </Modal>
    </>
  );
}
