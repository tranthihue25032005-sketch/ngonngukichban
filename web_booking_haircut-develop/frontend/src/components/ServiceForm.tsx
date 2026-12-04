import { Button, Form, Input, InputNumber } from "antd";
import { useLanguage } from "../contexts/LanguageContext";

export default function ServiceForm({
  onSubmit,
}: {
  onSubmit: (values: any) => void;
}) {
  const { t } = useLanguage();

  return (
    <Form layout="vertical" onFinish={onSubmit}>
      <Form.Item
        label={t("Tên dịch vụ", "Service name")}
        name="name"
        rules={[
          {
            required: true,
            message: t("Vui lòng nhập tên", "Please enter a name"),
          },
        ]}
      >
        <Input />
      </Form.Item>

      <Form.Item label={t("Mô tả", "Description")} name="description">
        <Input.TextArea rows={4} />
      </Form.Item>

      <Form.Item label={t("Thời gian thực hiện", "Duration")} name="duration_minutes">
        <InputNumber min={1} style={{ width: "100%" }} />
      </Form.Item>

      <Form.Item label={t("Giá", "Price")} name="price">
        <InputNumber min={0} style={{ width: "100%" }} />
      </Form.Item>

      <Button htmlType="submit" type="primary" onClick={() => {
    console.log("CLICK");
  }}>
        {t("Thêm mới", "Add new")}
      </Button>
    </Form>
  );
}
