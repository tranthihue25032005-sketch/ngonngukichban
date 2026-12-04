import { Modal, Form, Rate, Input, Button, message, Avatar, Skeleton, Select, Upload } from "antd";
import { useState, useEffect } from "react";
import { reviewService } from "../../../services/review.service";
import { barberService } from "../../../services/barber.service";
import type { IBooking } from "../../../types/booking.type";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserOutlined, PlusOutlined, LoadingOutlined } from "@ant-design/icons";
import { useLanguage } from "../../../contexts/LanguageContext";

interface ReviewModalProps {
  visible: boolean;
  onClose: () => void;
  booking: IBooking;
  allInvolvedBarberIds?: number[];
  reviewedBarberIds?: number[];
  onSuccess: () => void;
}

export default function ReviewModal({ visible, onClose, booking, onSuccess, allInvolvedBarberIds = [], reviewedBarberIds = [] }: ReviewModalProps) {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  
  useEffect(() => {
    if (visible && booking) {
      form.resetFields();
      
      let defaultFields: any = {
        barber_rating: 5,
        service_rating: 5,
        comment: ""
      };
      
      (booking as any).bookingServices?.forEach((bs: any) => {
        defaultFields[`service_rating_${bs.bookingServiceId || bs.id}`] = 5;
      });

      form.setFieldsValue(defaultFields);
    }
  }, [visible, booking, form]);
  
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string>("");
  const queryClient = useQueryClient();

  const actualBarberId = booking.barberId || (booking as any).barber_id;
  const [selectedBarberId, setSelectedBarberId] = useState<number>(actualBarberId);

  // Available barbers to review
  const availableBarberIds = allInvolvedBarberIds.length > 0 
    ? allInvolvedBarberIds.filter(id => !reviewedBarberIds.includes(id)) 
    : [actualBarberId].filter(id => !reviewedBarberIds.includes(id));
    
  // Update selectedBarberId when availableBarberIds changes
  useEffect(() => {
    if (availableBarberIds.length > 0 && !availableBarberIds.includes(selectedBarberId)) {
      setSelectedBarberId(availableBarberIds[0]);
    }
  }, [availableBarberIds, selectedBarberId]);

  // Fetch barbers
  const { data: barbersData, isLoading: isBarbersLoading } = useQuery({
    queryKey: ["barbers_data"],
    queryFn: () => barberService.getBarbers(),
    enabled: visible,
  });

  const isBarberLoading = false; // We use isBarbersLoading for both now

  const customUpload = async (options: any) => {
    const { file, onSuccess, onError } = options;
    const formData = new FormData();
    formData.append("image", file);
    setUploading(true);
    try {
      const backendUrl = import.meta.env.VITE_API_URL?.replace("/api", "/api") || "http://localhost:3000/api";
      const res = await fetch(`${backendUrl}/chatbox/upload-image`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setImageUrl(data.url);
        onSuccess("ok");
      } else {
        message.error(t("Lỗi khi tải ảnh lên", "Failed to upload the image"));
        onError(new Error("Upload failed"));
      }
    } catch (err) {
      console.error(err);
      message.error(t("Lỗi khi tải ảnh lên", "Failed to upload the image"));
      onError(err);
    } finally {
      setUploading(false);
    }
  };

    const handleFinish = async (values: any) => {
      setLoading(true);
      try {
        const serviceIds = (booking as any).serviceIds || 
                           (booking as any).service_ids || 
                           (booking as any).bookingServices?.map((s: any) => s.bookingServiceId || s.id) || [];
  
        let serviceReviews: any[] = [];
        Object.keys(values).forEach(key => {
          if (key.startsWith('service_rating_')) {
            const id = parseInt(key.replace('service_rating_', ''));
            if (!isNaN(id)) {
              serviceReviews.push({
                bookingServiceId: id,
                rating: values[key]
              });
            }
          }
        });
  
        await reviewService.createReview({
          bookingId: booking.id,
          customerId: booking.customerId || (booking as any).customer_id,
          barberId: selectedBarberId,
          barberRating: values.barber_rating,
          service_rating: values.service_rating,
          comment: values.comment,
          imageUrl: imageUrl,
          serviceReviews: serviceReviews
        }, serviceIds);
      
      queryClient.invalidateQueries({ queryKey: ["review", booking.id] });
      queryClient.invalidateQueries({ queryKey: ["customerBookings"] });
      queryClient.invalidateQueries({ queryKey: ["myBookingDetail", booking.id] });

      message.success(t("Cảm ơn bạn đã gửi đánh giá!", "Thank you for your review!"));
      form.resetFields();
      setImageUrl("");
      onSuccess();
    } catch (error: any) {
      console.error(error);
      const data = error.response?.data;
      if (data?.errors) {
        const firstError = Object.values(data.errors)[0] as string;
        message.error(t(`Lỗi: ${firstError}`, `Error: ${firstError}`));
      } else {
        message.error(data?.message || t("Gửi đánh giá thất bại, vui lòng thử lại sau.", "Failed to submit your review. Please try again later."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={<span style={{ fontSize: "18px" }}>{t("Đánh giá lịch hẹn", "Rate Your Appointment")}</span>}
      open={visible}
      onCancel={() => {
        setImageUrl("");
        onClose();
      }}
      footer={null}
      destroyOnClose
      zIndex={1050}
    >
      <div style={{ marginBottom: "20px", color: "#666", fontSize: "14px" }}>
        {t("Bạn đang đánh giá cho lịch hẹn mã ", "You are reviewing booking ")}<strong>{booking.bookingCode || (booking as any).booking_code}</strong>{t(" vào ngày ", " on ")}<strong>{booking.bookingDate || (booking as any).booking_date}</strong>.
      </div>
      
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
      >
        <div style={{ background: "#fdfbf7", border: "1px solid #f0e6d2", borderRadius: "8px", padding: "16px", marginBottom: "20px" }}>
          <h4 style={{ margin: "0 0 16px 0", color: "#C8A97E", fontSize: "15px" }}>{t("Đánh giá Thợ cắt tóc (Barber)", "Rate Your Barber")}</h4>
          
          {allInvolvedBarberIds.length > 1 && availableBarberIds.length > 0 && (
            <Form.Item label={t("Chọn Thợ cắt tóc bạn muốn đánh giá:", "Select the barber you want to rate:")} style={{ marginBottom: "16px" }}>
              <Select 
                value={selectedBarberId} 
                onChange={(val) => setSelectedBarberId(val)}
                style={{ width: "100%" }}
                loading={isBarbersLoading}
              >
                {barbersData?.filter((b: any) => availableBarberIds.includes(b.id)).map((b: any) => (
                  <Select.Option key={b.id} value={b.id}>
                    {b.fullName || b.full_name || b.name} (ID: {b.id})
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          )}
          
          {isBarbersLoading ? (
            <Skeleton active avatar paragraph={{ rows: 1 }} />
          ) : (() => {
            const displayBarber = barbersData?.find((b: any) => b.id === selectedBarberId);
            if (displayBarber) {
              return (
                <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
                  <Avatar size={50} src={displayBarber.avatar || (displayBarber as any).avatar_url || (displayBarber as any).avatarUrl} icon={<UserOutlined />} style={{ border: "2px solid #C8A97E" }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "15px" }}>{displayBarber.fullName || (displayBarber as any).full_name || displayBarber.name}</div>
                    <div style={{ fontSize: "13px", color: "#888" }}>{displayBarber.level || "Barber"}</div>
                  </div>
                </div>
              );
            }
            return (
              <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
                <Avatar size={50} icon={<UserOutlined />} style={{ border: "2px solid #C8A97E" }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: "15px" }}>{(booking as any).barberName || "Barber"}</div>
                </div>
              </div>
            );
          })()}

          <Form.Item
            name="barber_rating"
            label={t("Thái độ phục vụ và tay nghề của Barber thế nào?", "How was your barber's service and craftsmanship?")}
            rules={[{ required: true, message: t("Vui lòng chọn số sao đánh giá", "Please select a star rating") }]}
            style={{ marginBottom: 0 }}
          >
            <Rate style={{ color: "#C8A97E", fontSize: "24px" }} />
          </Form.Item>
        </div>

        <div style={{ background: "#fdfbf7", border: "1px solid #f0e6d2", borderRadius: "8px", padding: "16px", marginBottom: "20px" }}>
          <h4 style={{ margin: "0 0 16px 0", color: "#C8A97E", fontSize: "15px" }}>{t("Đánh giá Dịch vụ", "Rate Our Services")}</h4>
          
          {(booking as any).bookingServices?.length > 0 ? (
            (booking as any).bookingServices.map((bs: any, index: number) => (
              <Form.Item
                key={bs.id || bs.bookingServiceId || index}
                name={`service_rating_${bs.bookingServiceId || bs.id}`}
                label={`${t("Chất lượng dịch vụ:", "Service quality:")} ${bs.service?.name || t("Dịch vụ", "Service")}`}
                rules={[{ required: true, message: t("Vui lòng chọn số sao đánh giá", "Please select a star rating") }]}
                style={{ marginBottom: index === (booking as any).bookingServices.length - 1 ? 0 : "16px" }}
              >
                <Rate style={{ color: "#C8A97E", fontSize: "24px" }} />
              </Form.Item>
            ))
          ) : (
            <Form.Item
              name="service_rating"
              label={t("Chất lượng các dịch vụ bạn đã sử dụng thế nào?", "How was the quality of the services you used?")}
              rules={[{ required: true, message: t("Vui lòng chọn số sao đánh giá", "Please select a star rating") }]}
              style={{ marginBottom: 0 }}
            >
              <Rate style={{ color: "#C8A97E", fontSize: "24px" }} />
            </Form.Item>
          )}
        </div>

        <Form.Item
          name="comment"
          label={t("Nhận xét thêm (Không bắt buộc)", "Additional comments (optional)")}
        >
          <Input.TextArea
            rows={3}
            placeholder={t("Chia sẻ thêm về trải nghiệm của bạn...", "Share more about your experience...")}
          />
        </Form.Item>

        <Form.Item label={t("Đính kèm hình ảnh (nếu có)", "Attach a photo (optional)")}>
          <Upload
            name="avatar"
            listType="picture-card"
            className="avatar-uploader"
            showUploadList={false}
            customRequest={customUpload}
          >
            {imageUrl ? (
              <img src={imageUrl} alt="review" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />
            ) : (
              <div>
                {uploading ? <LoadingOutlined /> : <PlusOutlined />}
                <div style={{ marginTop: 8 }}>{t("Tải ảnh lên", "Upload photo")}</div>
              </div>
            )}
          </Upload>
        </Form.Item>

        <Form.Item style={{ marginTop: "24px", marginBottom: 0, textAlign: "right" }}>
          <Button onClick={onClose} size="large" style={{ marginRight: "12px" }}>{t("Hủy", "Cancel")}</Button>
          <Button type="primary" htmlType="submit" size="large" loading={loading} style={{ background: "#C8A97E", borderColor: "#C8A97E" }}>
            {t("Gửi đánh giá", "Submit Review")}
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
}
