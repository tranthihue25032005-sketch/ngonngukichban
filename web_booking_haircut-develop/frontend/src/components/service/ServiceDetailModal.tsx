import { Modal, Descriptions, Tag, Image as AntImage, Button, Space } from "antd";
import { EditOutlined, CopyOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { IService, IServiceCategory } from "../../types/service";
import { SERVICE_STATUS_ACTIVE } from "../../lib/constants";
import { formatVND } from "../../lib/helper";
import { useLanguage } from "../../contexts/LanguageContext";

interface ServiceDetailModalProps {
  service: IService | null;
  category?: IServiceCategory;
  open: boolean;
  onClose: () => void;
  onEdit: (service: IService) => void;
  onClone: (service: IService) => void;
}

export default function ServiceDetailModal({
  service,
  category,
  open,
  onClose,
  onEdit,
  onClone,
}: ServiceDetailModalProps) {
  const { t } = useLanguage();
  if (!service) return null;

  return (
    <Modal
      title={
        <div className="flex items-center gap-2">
          <span>{t("Chi tiết dịch vụ", "Service details")}</span>
          <Tag color="default">ID #{service.id}</Tag>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={680}
      footer={
        <div className="flex justify-between items-center pt-2">
          <Space>
            <Button
              icon={<CopyOutlined />}
              onClick={() => {
                onClone(service);
                onClose();
              }}
            >
              {t("Sao chép", "Duplicate")}
            </Button>
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => {
                onClose();
                onEdit(service);
              }}
            >
              {t("Chỉnh sửa", "Edit")}
            </Button>
          </Space>
          <Button onClick={onClose}>{t("Đóng (Esc)", "Close (Esc)")}</Button>
        </div>
      }
    >
      <div className="mt-4 flex flex-col gap-4">
        <div className="flex items-center gap-4 p-3 rounded-lg bg-gray-50 border border-gray-100">
          {service.image_url ? (
            <AntImage
              src={service.image_url}
              alt={service.name}
              width={88}
              height={88}
              style={{ objectFit: "cover", borderRadius: 10 }}
            />
          ) : (
            <div
              className="bg-gray-200 rounded-lg text-gray-400 flex items-center justify-center text-xs"
              style={{ width: 88, height: 88 }}
            >
              {t("Chưa có ảnh", "No image")}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div
              className="text-gray-800"
              style={{
                fontFamily: "'Be Vietnam Pro', 'Inter', sans-serif",
                fontSize: 18,
                fontWeight: 700,
                lineHeight: 1.4,
                margin: 0,
              }}
            >
              {service.name}
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Tag color="purple">{category?.name || t(`Danh mục #${service.category_id}`, `Category #${service.category_id}`)}</Tag>
              <Tag color={service.status === SERVICE_STATUS_ACTIVE ? "green" : "red"}>
                {service.status === SERVICE_STATUS_ACTIVE ? t("Hoạt động", "Active") : t("Ngừng hoạt động", "Inactive")}
              </Tag>
              <Tag color="blue">{service.duration_minutes} {t("phút", "min")}</Tag>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500">{t("Đơn giá", "Unit price")}</div>
            <div className="text-xl font-bold text-amber-600">{formatVND(service.price)}</div>
          </div>
        </div>

        <Descriptions bordered column={2} size="small">
          <Descriptions.Item label={t("Mã dịch vụ (ID)", "Service ID")}>#{service.id}</Descriptions.Item>
          <Descriptions.Item label={t("Danh mục", "Category")}>
            {category?.name || t("Không xác định", "Unknown")}
          </Descriptions.Item>
          <Descriptions.Item label={t("Giá dịch vụ", "Service price")}>
            <strong className="text-amber-600">{formatVND(service.price)}</strong>
          </Descriptions.Item>
          <Descriptions.Item label={t("Thời lượng", "Duration")}>{service.duration_minutes} {t("phút", "min")}</Descriptions.Item>
          <Descriptions.Item label={t("Yêu cầu đặt cọc", "Deposit required")}>
            {service.is_deposit_required ? (
              <Tag color="orange">{t("Có", "Yes")} ({service.deposit_percent}%)</Tag>
            ) : (
              <Tag color="default">{t("Không bắt buộc", "Not required")}</Tag>
            )}
          </Descriptions.Item>
          <Descriptions.Item label={t("Hoa hồng thợ", "Barber commission")}>
            <strong>{service.commission_rate ?? 0}%</strong>
          </Descriptions.Item>
          <Descriptions.Item label={t("Ngày tạo", "Created at")}>
            {service.created_at ? dayjs(service.created_at).format("DD/MM/YYYY HH:mm:ss") : "—"}
          </Descriptions.Item>
          <Descriptions.Item label={t("Cập nhật gần nhất", "Last updated")}>
            {service.updated_at ? dayjs(service.updated_at).format("DD/MM/YYYY HH:mm:ss") : "—"}
          </Descriptions.Item>
          <Descriptions.Item label={t("Đường dẫn ảnh", "Image URL")} span={2}>
            <span className="text-xs text-gray-500 break-all">{service.image_url || "—"}</span>
          </Descriptions.Item>
          <Descriptions.Item label={t("Mô tả chi tiết", "Description")} span={2}>
            <div className="whitespace-pre-line text-gray-700">
              {service.description || t("Chưa có mô tả chi tiết.", "No description available.")}
            </div>
          </Descriptions.Item>
        </Descriptions>
      </div>
    </Modal>
  );
}
