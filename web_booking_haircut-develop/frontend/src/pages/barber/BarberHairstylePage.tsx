import { useMemo, useState } from "react";
import {
  Button,
  Card,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Select,
  Spin,
  Tag,
  Typography,
  message,
} from "antd";
import {
  CalendarOutlined,
  DeleteOutlined,
  EditOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  FireOutlined,
  HeartOutlined,
  PlusOutlined,
  ScissorOutlined,
  SearchOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  useCreateHairstyle,
  useDeleteHairstyle,
  useHairstyles,
  useUpdateHairstyle,
} from "../../hooks/useHairstyles";
import {
  FACE_SHAPE_LABELS,
  type FaceShapeType,
  type IHairstyle,
  type IHairstylePayload,
} from "../../types/hairstyle";
import { useLanguage } from "../../contexts/LanguageContext";

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export default function BarberHairstylePage() {
  const { t, lang } = useLanguage();

  const getFaceShapeLabel = (shape?: FaceShapeType) => {
    if (!shape) return "";
    const enLabels: Record<FaceShapeType, string> = {
      OVAL: "Oval",
      ROUND: "Round",
      SQUARE: "Square",
      HEART: "Heart",
      DIAMOND: "Diamond",
      LONG: "Long",
    };
    return t(FACE_SHAPE_LABELS[shape], enLabels[shape]);
  };

  // 1. Fetch danh sách kiểu tóc từ API
  const { data: hairstyles = [], isLoading } = useHairstyles();

  // 2. State cho tìm kiếm, lọc khuôn mặt và xem chi tiết kiểu tóc (Modal)
  const [searchText, setSearchText] = useState("");
  const [filterFaceShape, setFilterFaceShape] = useState<string>("ALL");
  const [selectedHairstyle, setSelectedHairstyle] =
    useState<IHairstyle | null>(null);

  // 3. State và Form cho chức năng Thêm mới kiểu tóc (Modal - Không chuyển trang)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [form] = Form.useForm();
  const createMutation = useCreateHairstyle();

  const handleCreateHairstyle = async (values: any) => {
    try {
      const payload: IHairstylePayload = {
        name: values.name,
        description: values.description || "",
        faceShape: values.faceShape || "OVAL",
        recommendedAgeGroup: values.recommendedAgeGroup || "18-30 tuổi",
        trendScore: values.trendScore ? Number(values.trendScore) : 88,
        suitabilityScore: values.suitabilityScore
          ? Number(values.suitabilityScore)
          : 90,
        images: [
          {
            id: Date.now(),
            imageUrl:
              values.imageUrl ||
              "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&auto=format&fit=crop&q=80",
            displayOrder: 1,
          },
        ],
      };

      await createMutation.mutateAsync(payload);
      setIsAddModalOpen(false);
      form.resetFields();
    } catch (error) {
      console.error("Lỗi khi thêm mới kiểu tóc:", error);
    }
  };

  // 4. State & hook cho Sửa và Xóa kiểu tóc (Không chuyển trang)
  const [editingHairstyle, setEditingHairstyle] = useState<IHairstyle | null>(
    null
  );
  const [editForm] = Form.useForm();
  const updateMutation = useUpdateHairstyle();
  const deleteMutation = useDeleteHairstyle();

  const handleOpenEditModal = (item: IHairstyle) => {
    setEditingHairstyle(item);
    editForm.setFieldsValue({
      name: item.name,
      description: item.description || "",
      faceShape: item.faceShape || "OVAL",
      recommendedAgeGroup:
        item.recommendedAgeGroup || "18-30 tuổi",
      trendScore: item.trendScore || 85,
      suitabilityScore: item.suitabilityScore || 90,
      imageUrl:
        item.images?.[0]?.imageUrl ||
        item.images?.[0]?.imageUrl ||
        "",
    });
  };

  const handleUpdateHairstyle = async (values: any) => {
    if (!editingHairstyle) return;
    try {
      const payload: Partial<IHairstylePayload> = {
        name: values.name,
        description: values.description || "",
        faceShape: values.faceShape || "OVAL",
        recommendedAgeGroup: values.recommendedAgeGroup || "18-30 tuổi",
        trendScore: values.trendScore ? Number(values.trendScore) : 85,
        suitabilityScore: values.suitabilityScore
          ? Number(values.suitabilityScore)
          : 90,
        images: [
          {
            id: editingHairstyle.images?.[0]?.id || Date.now(),
            imageUrl:
              values.imageUrl ||
              "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&auto=format&fit=crop&q=80",
            displayOrder: 1,
          },
        ],
      };

      await updateMutation.mutateAsync({
        id: editingHairstyle.id,
        payload,
      });
      setEditingHairstyle(null);
      editForm.resetFields();
    } catch (error) {
      console.error("Lỗi khi cập nhật kiểu tóc:", error);
    }
  };

  const handleDeleteHairstyle = (item: IHairstyle) => {
    Modal.confirm({
      title: t("Xác nhận xóa kiểu tóc", "Confirm Delete Hairstyle"),
      icon: <ExclamationCircleOutlined className="text-red-500" />,
      content: (
        <div>
          {t("Bạn có chắc chắn muốn xóa kiểu tóc", "Are you sure you want to delete the hairstyle")}{" "}
          <strong className="text-gray-800">{item.name}</strong>
          {t(" không? Hành động này không thể hoàn tác.", "? This action cannot be undone.")}
        </div>
      ),
      okText: t("Xóa ngay", "Delete Now"),
      okType: "danger",
      cancelText: t("Hủy", "Cancel"),
      onOk: async () => {
        await deleteMutation.mutateAsync(item.id);
      },
    });
  };

  // 3. Bộ lọc danh sách kiểu tóc theo từ khóa và khuôn mặt phù hợp
  const filteredHairstyles = useMemo(() => {
    return hairstyles.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchText.toLowerCase()) ||
        (item.description &&
          item.description.toLowerCase().includes(searchText.toLowerCase()));

      const shape = item.faceShape;
      const matchFaceShape =
        filterFaceShape === "ALL" || shape === filterFaceShape;

      return matchSearch && matchFaceShape;
    });
  }, [hairstyles, searchText, filterFaceShape]);

  // Màu sắc Tag cho từng loại khuôn mặt
  const getFaceShapeTagColor = (shape?: FaceShapeType) => {
    switch (shape) {
      case "OVAL":
        return "blue";
      case "ROUND":
        return "cyan";
      case "SQUARE":
        return "purple";
      case "HEART":
        return "magenta";
      case "DIAMOND":
        return "geekblue";
      case "LONG":
        return "gold";
      default:
        return "default";
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* HEADER & FILTER SECTION */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <ScissorOutlined className="text-2xl" />
          </div>
          <div>
            <Title level={3} className="!mb-0 !text-gray-800">
              {t("Gallery Kiểu Tóc", "Hairstyle Gallery")}
            </Title>
            <Text className="text-gray-500 text-sm">
              {t(
                "Tham khảo bộ sưu tập các kiểu tóc xu hướng và chỉ số phù hợp với từng khuôn mặt khách hàng",
                "Explore the collection of trending hairstyles and suitability scores for each client face shape"
              )}
            </Text>
          </div>
        </div>

        {/* THANH TÌM KIẾM & BỘ LỌC GỌN GÀNG - NÚT THÊM GÓC PHẢI */}
        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              size="large"
              placeholder={t("Tìm kiếm tên kiểu tóc, mô tả...", "Search by hairstyle name, description...")}
              prefix={<SearchOutlined className="text-gray-400 mr-2" />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              style={{ width: 380 }}
              className="rounded-xl"
            />
            <Select
              size="large"
              value={filterFaceShape}
              onChange={setFilterFaceShape}
              style={{ width: 220 }}
              className="rounded-xl"
            >
              <Option value="ALL">{t("Tất cả khuôn mặt", "All Face Shapes")}</Option>
              {(Object.keys(FACE_SHAPE_LABELS) as FaceShapeType[]).map(
                (key) => (
                  <Option key={key} value={key}>
                    {getFaceShapeLabel(key)}
                  </Option>
                )
              )}
            </Select>
          </div>

          {/* NÚT THÊM KIỂU TÓC Ở GÓC PHẢI */}
          <div className="flex justify-end">
            <Button
              type="primary"
              size="large"
              icon={<PlusOutlined />}
              className="rounded-xl px-5 bg-blue-600 hover:bg-blue-700 font-medium shadow-sm"
              onClick={() => {
                form.resetFields();
                setIsAddModalOpen(true);
              }}
            >
              {t("Thêm kiểu tóc", "Add Hairstyle")}
            </Button>
          </div>
        </div>
      </div>

      {/* LIST GALLERY SECTION */}
      {isLoading ? (
        <div className="flex justify-center items-center py-20 bg-white rounded-2xl shadow-sm">
          <Spin size="large" tip={t("Đang tải danh sách kiểu tóc...", "Loading hairstyles...")} />
        </div>
      ) : filteredHairstyles.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border border-gray-100 text-center">
          <Empty
            description={
              <span className="text-gray-500">
                {t(
                  "Không tìm thấy kiểu tóc nào phù hợp. Hãy thử thay đổi từ khóa hoặc bộ lọc!",
                  "No matching hairstyles found. Try changing your keyword or filter!"
                )}
              </span>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredHairstyles.map((item) => {
            const shape = item.faceShape;
            const ageGroup =
              item.recommendedAgeGroup;
            const trend = item.trendScore || 0;
            const suitability =
              item.suitabilityScore || 0;
            const coverImage =
              item.images?.[0]?.imageUrl ||
              item.images?.[0]?.imageUrl ||
              "https://placehold.co/600x400/f3f4f6/9ca3af?text=No+Image";

            return (
              <Card
                key={item.id}
                onClick={() => setSelectedHairstyle(item)}
                className="overflow-hidden rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer group/card"
                bodyStyle={{
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                }}
                cover={
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100 group">
                    <img
                      alt={item.name}
                      src={coverImage}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                    {shape && (
                      <div className="absolute top-3 left-3 z-10">
                        <Tag
                          color={getFaceShapeTagColor(shape)}
                          className="font-semibold px-2.5 py-0.5 rounded-full shadow-sm"
                        >
                          {getFaceShapeLabel(shape)}
                        </Tag>
                      </div>
                    )}
                    {/* OVERLAY XEM CHI TIẾT KHI HOVER */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2 text-white font-medium text-sm">
                      <EyeOutlined className="text-lg" />
                      <span>{t("Xem chi tiết", "View Details")}</span>
                    </div>
                  </div>
                }
              >
                <div className="flex-1 space-y-2.5">
                  <Title
                    level={5}
                    className="!mb-1 line-clamp-1 !text-gray-800 group-hover/card:text-blue-600 transition-colors"
                  >
                    {item.name}
                  </Title>
                  <Paragraph className="text-gray-500 text-xs line-clamp-2 !mb-3 min-h-[32px]">
                    {item.description ||
                      t("Chưa có mô tả chi tiết cho kiểu tóc này.", "No detailed description available for this hairstyle.")}
                  </Paragraph>

                  {/* THÔNG TIN CHỈ SỐ */}
                  <div className="grid grid-cols-2 gap-2 bg-gray-50 p-2.5 rounded-xl text-xs">
                    <div className="flex items-center gap-1.5 text-gray-700">
                      <FireOutlined className="text-orange-500 text-sm" />
                      <span>{t("Xu hướng:", "Trend:")}</span>
                      <strong className="text-orange-600 font-bold ml-auto">
                        {trend}/100
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5 text-gray-700">
                      <HeartOutlined className="text-red-500 text-sm" />
                      <span>{t("Độ hợp:", "Suitability:")}</span>
                      <strong className="text-red-600 font-bold ml-auto">
                        {suitability}/100
                      </strong>
                    </div>
                  </div>

                  {ageGroup && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 pt-1 border-t border-gray-100 mt-2">
                      <UserOutlined className="text-blue-500" />
                      <span>{t("Độ tuổi đề xuất:", "Recommended Age:")}</span>
                      <span className="font-semibold text-gray-700">
                        {ageGroup}
                      </span>
                    </div>
                  )}

                  {/* HÀNG ICON SỬA & XÓA - KHÔNG MỞ DETAIL MODAL KHI CLICK */}
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-end gap-2 mt-2">
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined className="text-base" />}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium px-3 rounded-lg flex items-center gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditModal(item);
                      }}
                    >
                      {t("Sửa", "Edit")}
                    </Button>
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined className="text-base" />}
                      className="hover:bg-red-50 font-medium px-3 rounded-lg flex items-center gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteHairstyle(item);
                      }}
                    >
                      {t("Xóa", "Delete")}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* MODAL XEM CHI TIẾT KIỂU TÓC - KHÔNG CHUYỂN TRANG */}
      <Modal
        open={!!selectedHairstyle}
        onCancel={() => setSelectedHairstyle(null)}
        footer={[
          <Button
            key="close"
            type="primary"
            size="large"
            className="rounded-xl px-6 bg-blue-600 hover:bg-blue-700 font-medium"
            onClick={() => setSelectedHairstyle(null)}
          >
            {t("Đóng", "Close")}
          </Button>,
        ]}
        width={750}
        title={
          <div className="flex items-center gap-2.5 text-gray-800 text-lg py-1 border-b border-gray-100">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
              <ScissorOutlined />
            </div>
            <span>{t("Chi tiết kiểu tóc", "Hairstyle Details")}</span>
          </div>
        }
        centered
        className="rounded-2xl overflow-hidden"
      >
        {selectedHairstyle && (
          <div className="pt-4 pb-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* CỘT TRÁI: HÌNH ẢNH KIỂU TÓC */}
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden shadow-md bg-gray-100 border border-gray-100">
                  <img
                    src={
                      selectedHairstyle.images?.[0]?.imageUrl ||
                      selectedHairstyle.images?.[0]?.imageUrl ||
                      "https://placehold.co/600x400/f3f4f6/9ca3af?text=No+Image"
                    }
                    alt={selectedHairstyle.name}
                    className="w-full h-full object-cover object-top"
                  />
                  {(selectedHairstyle.faceShape ||
                    selectedHairstyle.faceShape) && (
                    <div className="absolute top-3 left-3">
                      <Tag
                        color={getFaceShapeTagColor(
                          selectedHairstyle.faceShape ||
                            selectedHairstyle.faceShape
                        )}
                        className="font-semibold px-3 py-1 rounded-full shadow-sm text-sm"
                      >
                        {getFaceShapeLabel(
                          selectedHairstyle.faceShape ||
                            selectedHairstyle.faceShape
                        )}
                      </Tag>
                    </div>
                  )}
                </div>

                {/* DANH SÁCH ẢNH THUMBNAIL (NẾU CÓ NHIỀU ẢNH) */}
                {selectedHairstyle.images &&
                  selectedHairstyle.images.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {selectedHairstyle.images.map((img, idx) => (
                        <div
                          key={img.id || idx}
                          className="w-16 h-16 rounded-xl overflow-hidden border-2 border-blue-500 flex-shrink-0"
                        >
                          <img
                            src={img.imageUrl || img.imageUrl}
                            alt=""
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              {/* CỘT PHẢI: THÔNG TIN CHI TIẾT */}
              <div className="space-y-4">
                <div>
                  <Title level={4} className="!mb-1 !text-gray-900">
                    {selectedHairstyle.name}
                  </Title>
                  {(selectedHairstyle.created_at ||
                    selectedHairstyle.createdAt) && (
                    <Text className="text-gray-400 text-xs flex items-center gap-1">
                      <CalendarOutlined />
                      {t("Ngày tạo:", "Created Date:")}{" "}
                      {new Date(
                        selectedHairstyle.created_at ||
                          selectedHairstyle.createdAt ||
                          ""
                      ).toLocaleDateString(lang === "en" ? "en-US" : "vi-VN")}
                    </Text>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {t("Chỉ số đánh giá kiểu tóc", "Hairstyle Rating Metrics")}
                  </div>

                  {/* PROGRESS BAR XU HƯỚNG */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="flex items-center gap-1.5 text-gray-700">
                        <FireOutlined className="text-orange-500 text-sm" />
                        {t("Độ xu hướng (Trend)", "Trend Score")}
                      </span>
                      <strong className="text-orange-600">
                        {selectedHairstyle.trendScore ||
                          selectedHairstyle.trendScore ||
                          0}
                        /100
                      </strong>
                    </div>
                    <Progress
                      percent={
                        selectedHairstyle.trendScore ||
                        selectedHairstyle.trendScore ||
                        0
                      }
                      showInfo={false}
                      strokeColor={{ "0%": "#ff9a9e", "100%": "#fecfef" }}
                      size="small"
                    />
                  </div>

                  {/* PROGRESS BAR ĐỘ PHÙ HỢP */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="flex items-center gap-1.5 text-gray-700">
                        <HeartOutlined className="text-red-500 text-sm" />
                        {t("Độ hợp khuôn mặt (Suitability)", "Face Shape Suitability")}
                      </span>
                      <strong className="text-red-600">
                        {selectedHairstyle.suitabilityScore ||
                          selectedHairstyle.suitabilityScore ||
                          0}
                        /100
                      </strong>
                    </div>
                    <Progress
                      percent={
                        selectedHairstyle.suitabilityScore ||
                        selectedHairstyle.suitabilityScore ||
                        0
                      }
                      showInfo={false}
                      strokeColor={{ "0%": "#f6d365", "100%": "#fda085" }}
                      size="small"
                    />
                  </div>
                </div>

                {/* THÔNG TIN KHÁC */}
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500 flex items-center gap-1.5">
                      <UserOutlined className="text-blue-500" />
                      {t("Độ tuổi đề xuất:", "Recommended Age:")}
                    </span>
                    <span className="font-semibold text-gray-800">
                      {selectedHairstyle.recommendedAgeGroup ||
                        selectedHairstyle.recommendedAgeGroup ||
                        t("Mọi độ tuổi", "All ages")}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">{t("Khuôn mặt phù hợp:", "Suitable Face Shape:")}</span>
                    <Tag
                      color={getFaceShapeTagColor(
                        selectedHairstyle.faceShape ||
                          selectedHairstyle.faceShape
                      )}
                      className="font-semibold m-0"
                    >
                      {getFaceShapeLabel(
                        selectedHairstyle.faceShape ||
                          selectedHairstyle.faceShape
                      ) || t("Tất cả", "All")}
                    </Tag>
                  </div>
                </div>

                {/* MÔ TẢ */}
                <div className="space-y-1 pt-1">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {t("Mô tả tạo mẫu tóc", "Hairstyle Description")}
                  </div>
                  <Paragraph className="text-gray-600 text-sm leading-relaxed bg-blue-50/50 p-3.5 rounded-xl border border-blue-100/50 !mb-0">
                    {selectedHairstyle.description ||
                      t("Chưa có mô tả chi tiết cho kiểu tóc này.", "No detailed description available for this hairstyle.")}
                  </Paragraph>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL THÊM KIỂU TÓC MỚI - KHÔNG CHUYỂN TRANG */}
      <Modal
        open={isAddModalOpen}
        onCancel={() => setIsAddModalOpen(false)}
        title={
          <div className="flex items-center gap-2.5 text-gray-800 text-lg py-1 border-b border-gray-100">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
              <PlusOutlined />
            </div>
            <span>{t("Thêm kiểu tóc mới vào Gallery", "Add New Hairstyle to Gallery")}</span>
          </div>
        }
        footer={null}
        width={650}
        centered
        className="rounded-2xl overflow-hidden"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateHairstyle}
          className="pt-4 space-y-2"
        >
          <Form.Item
            name="name"
            label={<span className="font-semibold text-gray-700">{t("Tên kiểu tóc", "Hairstyle Name")}</span>}
            rules={[
              { required: true, message: t("Vui lòng nhập tên kiểu tóc!", "Please enter the hairstyle name!") },
            ]}
          >
            <Input
              size="large"
              placeholder={t("Ví dụ: Undercut Quiff Hiện Đại", "e.g. Modern Undercut Quiff")}
              className="rounded-xl"
            />
          </Form.Item>

          <Form.Item
            name="description"
            label={<span className="font-semibold text-gray-700">{t("Mô tả chi tiết", "Detailed Description")}</span>}
          >
            <Input.TextArea
              rows={3}
              placeholder={t(
                "Mô tả kỹ thuật cắt, đặc điểm nổi bật hoặc cách chăm sóc tóc...",
                "Describe cutting techniques, key features, or hair care tips..."
              )}
              className="rounded-xl"
            />
          </Form.Item>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Form.Item
              name="faceShape"
              label={<span className="font-semibold text-gray-700">{t("Khuôn mặt phù hợp", "Suitable Face Shape")}</span>}
              initialValue="OVAL"
            >
              <Select size="large" className="rounded-xl">
                {(Object.keys(FACE_SHAPE_LABELS) as FaceShapeType[]).map(
                  (key) => (
                    <Option key={key} value={key}>
                      {getFaceShapeLabel(key)}
                    </Option>
                  )
                )}
              </Select>
            </Form.Item>

            <Form.Item
              name="recommendedAgeGroup"
              label={<span className="font-semibold text-gray-700">{t("Độ tuổi đề xuất", "Recommended Age Group")}</span>}
              initialValue="18-30 tuổi"
            >
              <Input
                size="large"
                placeholder={t("Ví dụ: 18-30 tuổi", "e.g. 18-30 years old")}
                className="rounded-xl"
              />
            </Form.Item>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Form.Item
              name="trendScore"
              label={<span className="font-semibold text-gray-700">{t("Điểm xu hướng (0 - 100)", "Trend Score (0 - 100)")}</span>}
              initialValue={88}
            >
              <InputNumber
                size="large"
                min={0}
                max={100}
                className="w-full rounded-xl"
              />
            </Form.Item>

            <Form.Item
              name="suitabilityScore"
              label={<span className="font-semibold text-gray-700">{t("Điểm phù hợp (0 - 100)", "Suitability Score (0 - 100)")}</span>}
              initialValue={90}
            >
              <InputNumber
                size="large"
                min={0}
                max={100}
                className="w-full rounded-xl"
              />
            </Form.Item>
          </div>

          <Form.Item
            name="imageUrl"
            label={<span className="font-semibold text-gray-700">{t("Đường dẫn hình ảnh (URL)", "Image URL")}</span>}
          >
            <Input
              size="large"
              placeholder={t(
                "Nhập link ảnh hoặc để trống để dùng ảnh mẫu chuẩn Unsplash",
                "Enter image URL or leave blank to use default Unsplash sample"
              )}
              className="rounded-xl"
            />
          </Form.Item>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
            <Button
              size="large"
              className="rounded-xl px-6"
              onClick={() => setIsAddModalOpen(false)}
            >
              {t("Hủy", "Cancel")}
            </Button>
            <Button
              type="primary"
              size="large"
              htmlType="submit"
              loading={createMutation.isPending}
              className="rounded-xl px-6 bg-blue-600 hover:bg-blue-700 font-medium"
            >
              {t("Thêm kiểu tóc", "Add Hairstyle")}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* MODAL SỬA KIỂU TÓC - KHÔNG CHUYỂN TRANG */}
      <Modal
        open={!!editingHairstyle}
        onCancel={() => setEditingHairstyle(null)}
        title={
          <div className="flex items-center gap-2.5 text-gray-800 text-lg py-1 border-b border-gray-100">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
              <EditOutlined />
            </div>
            <span>{t("Cập nhật kiểu tóc:", "Update Hairstyle:")} {editingHairstyle?.name}</span>
          </div>
        }
        footer={null}
        width={650}
        centered
        className="rounded-2xl overflow-hidden"
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleUpdateHairstyle}
          className="pt-4 space-y-2"
        >
          <Form.Item
            name="name"
            label={<span className="font-semibold text-gray-700">{t("Tên kiểu tóc", "Hairstyle Name")}</span>}
            rules={[
              { required: true, message: t("Vui lòng nhập tên kiểu tóc!", "Please enter the hairstyle name!") },
            ]}
          >
            <Input
              size="large"
              placeholder={t("Ví dụ: Undercut Quiff Hiện Đại", "e.g. Modern Undercut Quiff")}
              className="rounded-xl"
            />
          </Form.Item>

          <Form.Item
            name="description"
            label={<span className="font-semibold text-gray-700">{t("Mô tả chi tiết", "Detailed Description")}</span>}
          >
            <Input.TextArea
              rows={3}
              placeholder={t(
                "Mô tả kỹ thuật cắt, đặc điểm nổi bật hoặc cách chăm sóc tóc...",
                "Describe cutting techniques, key features, or hair care tips..."
              )}
              className="rounded-xl"
            />
          </Form.Item>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Form.Item
              name="faceShape"
              label={<span className="font-semibold text-gray-700">{t("Khuôn mặt phù hợp", "Suitable Face Shape")}</span>}
            >
              <Select size="large" className="rounded-xl">
                {(Object.keys(FACE_SHAPE_LABELS) as FaceShapeType[]).map(
                  (key) => (
                    <Option key={key} value={key}>
                      {getFaceShapeLabel(key)}
                    </Option>
                  )
                )}
              </Select>
            </Form.Item>

            <Form.Item
              name="recommendedAgeGroup"
              label={<span className="font-semibold text-gray-700">{t("Độ tuổi đề xuất", "Recommended Age Group")}</span>}
            >
              <Input
                size="large"
                placeholder={t("Ví dụ: 18-30 tuổi", "e.g. 18-30 years old")}
                className="rounded-xl"
              />
            </Form.Item>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Form.Item
              name="trendScore"
              label={<span className="font-semibold text-gray-700">{t("Điểm xu hướng (0 - 100)", "Trend Score (0 - 100)")}</span>}
            >
              <InputNumber
                size="large"
                min={0}
                max={100}
                className="w-full rounded-xl"
              />
            </Form.Item>

            <Form.Item
              name="suitabilityScore"
              label={<span className="font-semibold text-gray-700">{t("Điểm phù hợp (0 - 100)", "Suitability Score (0 - 100)")}</span>}
            >
              <InputNumber
                size="large"
                min={0}
                max={100}
                className="w-full rounded-xl"
              />
            </Form.Item>
          </div>

          <Form.Item
            name="imageUrl"
            label={<span className="font-semibold text-gray-700">{t("Đường dẫn hình ảnh (URL)", "Image URL")}</span>}
          >
            <Input
              size="large"
              placeholder={t(
                "Nhập link ảnh hoặc để trống để dùng ảnh mẫu chuẩn Unsplash",
                "Enter image URL or leave blank to use default Unsplash sample"
              )}
              className="rounded-xl"
            />
          </Form.Item>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
            <Button
              size="large"
              className="rounded-xl px-6"
              onClick={() => setEditingHairstyle(null)}
            >
              {t("Hủy", "Cancel")}
            </Button>
            <Button
              type="primary"
              size="large"
              htmlType="submit"
              loading={updateMutation.isPending}
              className="rounded-xl px-6 bg-blue-600 hover:bg-blue-700 font-medium"
            >
              {t("Lưu thay đổi", "Save Changes")}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
