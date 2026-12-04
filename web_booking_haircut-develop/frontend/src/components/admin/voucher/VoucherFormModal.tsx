import { useEffect } from "react";
import { Modal, Form, Input, InputNumber, Select, DatePicker, Row, Col } from "antd";
import dayjs from "dayjs";
import type { IVoucher } from "../../../types/voucher";
import { useLanguage } from "../../../contexts/LanguageContext";

interface VoucherFormModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: (data: Partial<IVoucher>) => void;
  initialData?: IVoucher | null;
  loading?: boolean;
}

const { Option } = Select;
const { TextArea } = Input;

export default function VoucherFormModal({
  open,
  onCancel,
  onSuccess,
  initialData,
  loading,
}: VoucherFormModalProps) {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  const discountType = Form.useWatch("discountType", form);

  useEffect(() => {
    if (open) {
      if (initialData) {
        form.setFieldsValue({
          ...initialData,
          discountValue: initialData.discountValue ? Number(initialData.discountValue) : undefined,
          maxDiscountAmount: initialData.maxDiscountAmount ? Number(initialData.maxDiscountAmount) : undefined,
          minOrderAmount: initialData.minOrderAmount ? Number(initialData.minOrderAmount) : undefined,
          startDate: initialData.startDate ? dayjs(initialData.startDate) : undefined,
          endDate: initialData.endDate ? dayjs(initialData.endDate) : undefined,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          discountType: "PERCENT",
          status: "ACTIVE",
          minOrderAmount: 0,
        });
      }
    }
  }, [open, initialData, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      
      const payload: Partial<IVoucher> = {
        ...values,
        startDate: values.startDate ? values.startDate.toISOString() : undefined,
        endDate: values.endDate ? values.endDate.toISOString() : undefined,
      };

      onSuccess(payload);
    } catch (error) {
      // Validate failed
    }
  };

  return (
    <Modal
      title={initialData ? t("Chỉnh sửa Voucher", "Edit Voucher") : t("Thêm Voucher mới", "Add New Voucher")}
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
      width={700}
      okText={t("Lưu", "Save")}
      cancelText={t("Hủy", "Cancel")}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="code"
              label={t("Mã Voucher", "Voucher Code")}
              rules={[
                { required: true, message: t("Vui lòng nhập mã Voucher", "Please enter the voucher code") },
                { min: 3, message: t("Mã phải từ 3 ký tự trở lên", "Code must be at least 3 characters") },
              ]}
            >
              <Input
                placeholder={t("VD: SALE20", "e.g. SALE20")}
                style={{ textTransform: "uppercase", height: 38 }}
                disabled={!!initialData}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="name"
              label={t("Tên Voucher", "Voucher Name")}
              rules={[
                { required: true, message: t("Vui lòng nhập tên Voucher", "Please enter the voucher name") },
              ]}
            >
              <Input placeholder={t("VD: Giảm 20% cho học sinh", "e.g. 20% off for students")} style={{ height: 38 }} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="discountType"
              label={t("Loại giảm giá", "Discount Type")}
              rules={[{ required: true, message: t("Vui lòng chọn loại giảm giá", "Please select discount type") }]}
            >
              <Select>
                <Option value="PERCENT">{t("Phần trăm (%)", "Percentage (%)")}</Option>
                <Option value="FIXED">{t("Số tiền cố định (VNĐ)", "Fixed Amount (VND)")}</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="discountValue"
              label={t("Giá trị giảm", "Discount Value")}
              rules={[
                { required: true, message: t("Vui lòng nhập giá trị giảm", "Please enter discount value") },
                { type: "number", min: 1, message: t("Giá trị giảm phải > 0", "Discount value must be > 0") },
                () => ({
                  validator(_, value) {
                    if (discountType === "PERCENT" && value > 100) {
                      return Promise.reject(new Error(t("Phần trăm không được lớn hơn 100", "Percentage cannot exceed 100")));
                    }
                    return Promise.resolve();
                  },
                }),
              ]}
            >
              <InputNumber
                className="w-100"
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                parser={(value) => value!.replace(/\$\s?|(,*)/g, "")}
                addonAfter={discountType === "PERCENT" ? "%" : t("VNĐ", "VND")}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="maxDiscountAmount"
              label={t("Giảm tối đa (VNĐ)", "Max Discount (VND)")}
              rules={[
                {
                  required: discountType === "PERCENT",
                  message: t("Vui lòng nhập mức giảm tối đa", "Please enter maximum discount amount"),
                },
                { type: "number", min: 1, message: t("Mức giảm tối đa phải > 0", "Maximum discount must be > 0") },
              ]}
            >
              <InputNumber
                className="w-100"
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                parser={(value) => value!.replace(/\$\s?|(,*)/g, "")}
                disabled={discountType === "FIXED"}
                addonAfter={t("VNĐ", "VND")}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="minOrderAmount"
              label={t("Đơn hàng tối thiểu (VNĐ)", "Min Order Amount (VND)")}
              rules={[{ type: "number", min: 0, message: t("Giá trị không được âm", "Value cannot be negative") }]}
            >
              <InputNumber
                className="w-100"
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                parser={(value) => value!.replace(/\$\s?|(,*)/g, "")}
                addonAfter={t("VNĐ", "VND")}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="quantity"
              label={t("Số lượng", "Quantity")}
              rules={[
                { type: "number", min: 1, message: t("Số lượng phải > 0", "Quantity must be > 0") },
                () => ({
                  validator(_, value) {
                    if (initialData && value !== undefined && value !== null && value < initialData.usedCount) {
                      return Promise.reject(new Error(t(`Số lượng không được nhỏ hơn lượt đã dùng (${initialData.usedCount})`, `Quantity cannot be less than used count (${initialData.usedCount})`)));
                    }
                    return Promise.resolve();
                  },
                }),
              ]}
              tooltip={t("Để trống nếu không giới hạn số lượng", "Leave blank for unlimited quantity")}
            >
              <InputNumber className="w-100" placeholder={t("Không giới hạn", "Unlimited")} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="status"
              label={t("Trạng thái", "Status")}
              rules={[{ required: true }]}
              tooltip={t("Đổi trạng thái ở ngoài danh sách", "Change status from the voucher list")}
            >
              <Select disabled={initialData ? true : false}>
                <Option value="ACTIVE">{t("Hoạt động", "Active")}</Option>
                <Option value="INACTIVE">{t("Ngừng hoạt động", "Inactive")}</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="startDate" label={t("Ngày bắt đầu", "Start Date")}>
              <DatePicker
                showTime
                format="YYYY-MM-DD HH:mm:ss"
                className="w-100"
                placeholder={t("Chọn ngày bắt đầu", "Select start date")}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="endDate"
              label={t("Ngày kết thúc", "End Date")}
              dependencies={["startDate"]}
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || !getFieldValue("startDate")) {
                      return Promise.resolve();
                    }
                    if (value.isBefore(getFieldValue("startDate"))) {
                      return Promise.reject(new Error(t("Ngày kết thúc phải sau ngày bắt đầu", "End date must be after start date")));
                    }
                    return Promise.resolve();
                  },
                }),
              ]}
            >
              <DatePicker
                showTime
                format="YYYY-MM-DD HH:mm:ss"
                className="w-100"
                placeholder={t("Chọn ngày kết thúc", "Select end date")}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label={t("Mô tả", "Description")}>
          <TextArea rows={3} placeholder={t("Mô tả chi tiết về Voucher", "Detailed description of the voucher")} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
