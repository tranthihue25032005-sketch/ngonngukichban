import { useMemo, useEffect } from "react";
import { Modal, Form, Input, Select, DatePicker, Button, message } from "antd";
import dayjs from "dayjs";
import { useServices } from "../../hooks/useService";
import { useAvailableSlots, useCreateBooking, useAvailableBarbers } from "../../hooks/useBookingQueries";
import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../api/axiosClient";
import { filterSelectedServiceIds, isServiceDisabled } from "../../lib/helper";
import type { ICreateBookingPayload } from "../../types/booking.type";
import { useLanguage, tl } from "../../contexts/LanguageContext";

interface Props {
  open: boolean;
  onCancel: () => void;
}

export default function CreateBookingModal({ open, onCancel }: Props) {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const { data: services = [], isLoading: isLoadingServices } = useServices();
  const { data: vouchersRaw, isLoading: isLoadingVouchers } = useQuery({
    queryKey: ["vouchers-active"],
    queryFn: () => axiosClient.get("/vouchers/available").then(r => r.data?.data || (Array.isArray(r.data) ? r.data : [])),
    staleTime: 1000 * 60 * 5,
  });
  const vouchers = Array.isArray(vouchersRaw) ? vouchersRaw : (vouchersRaw?.data || []);
  const createBookingMutation = useCreateBooking();

  // Watch form fields to calculate duration & slots
  const selectedServiceIds = Form.useWatch("serviceIds", form) || [];
  const selectedDate = Form.useWatch("date", form);
  const selectedStartTime = Form.useWatch("startTime", form);
  const selectedVoucherId = Form.useWatch("voucherId", form);

  // Calculate totals based on selected services and voucher
  const { barberDuration, totalDuration, totalAmount, discountAmount, finalAmount } = useMemo(() => {
    let dur = 0;
    let bDur = 0;
    let amt = 0;
    selectedServiceIds.forEach((id: number) => {
      const s = services.find(x => x.id === id);
      if (s) {
        dur += Number(s.duration_minutes) || 0;
        amt += Number(s.price) || 0;
        
        if (s.category_id === 6 || (s.name && s.name.toLowerCase().includes("combo"))) {
          bDur += 50;
        } else if (!s.is_spa) {
          bDur += Number(s.duration_minutes) || 0;
        }
      }
    });

    let discount = 0;
    if (selectedVoucherId) {
      const v = vouchers.find((x: any) => x.id === selectedVoucherId);
      if (v && amt >= v.minOrderAmount) {
        if (v.discountType === "PERCENT") {
          discount = (amt * v.discountValue) / 100;
        } else {
          discount = v.discountValue;
        }
        if (v.maxDiscountAmount && discount > v.maxDiscountAmount) {
          discount = v.maxDiscountAmount;
        }
      }
    }
    
    return { 
      barberDuration: bDur,
      totalDuration: dur, 
      totalAmount: amt, 
      discountAmount: discount, 
      finalAmount: Math.max(0, amt - discount) 
    };
  }, [selectedServiceIds, services, selectedVoucherId, vouchers]);

  useEffect(() => {
    if (selectedVoucherId) {
      const v = vouchers.find((x: any) => x.id === selectedVoucherId);
      if (v && totalAmount < v.minOrderAmount) {
        form.setFieldValue("voucherId", undefined);
        message.warning(
          tl(
            `Đã tự động gỡ voucher vì tổng thanh toán chưa đạt đơn tối thiểu (${v.minOrderAmount.toLocaleString()}đ)`,
            `Voucher automatically removed because the total does not meet the minimum order (${v.minOrderAmount.toLocaleString()}đ)`
          )
        );
      }
    }
  }, [totalAmount, selectedVoucherId, vouchers, form]);

  const { data: availableSlots = [], isFetching: isFetchingSlots } = useAvailableSlots({
    barberId: undefined, // Lấy slot rảnh của cả tiệm
    date: selectedDate ? selectedDate.format("YYYY-MM-DD") : "",
    duration: barberDuration,
    serviceIds: selectedServiceIds,
  });

  const hasAvailableSlots = availableSlots.length > 0 && availableSlots.some((slot: any) => slot.isAvailable === true || slot.is_available === true);

  const { data: barbersData = { barbers: [], suggestions: [] }, isFetching: isFetchingBarbers } = useAvailableBarbers({
    date: selectedDate ? selectedDate.format("YYYY-MM-DD") : "",
    time: selectedStartTime || "",
    duration: barberDuration, // Tính toán theo barberDuration
  });

  const availableBarbers = barbersData.barbers || [];
  const hasAvailableBarbers = availableBarbers.length > 0;

  const handleSubmit = (values: any) => {
    if (selectedServiceIds.length === 0) {
      message.error(t("Vui lòng chọn ít nhất một dịch vụ", "Please select at least one service"));
      return;
    }
    
    // Calculate end time
    const [hours, minutes] = values.startTime.split(":").map(Number);
    const endTime = dayjs()
        .hour(hours)
        .minute(minutes)
        .add(totalDuration, "minute")
        .format("HH:mm:ss");

    // BR009 logic inside payload if needed, but for receptionist, we might assume Cash or Online. 
    // Since Receptionist creates it, let's use CASH and 0 deposit.
    const payload: ICreateBookingPayload = {
      customerName: values.customerName,
      customerPhone: values.customerPhone,
      customerEmail: values.customerEmail,
      serviceIds: values.serviceIds,
      barberId: values.barberId,
      bookingDate: values.date.format("YYYY-MM-DD"),
      startTime: values.startTime,
      endTime: endTime,
      note: values.note,
      voucherId: values.voucherId || null,
      totalDuration,
      totalAmount,
      discountAmount,
      finalAmount,
      depositAmount: 0, 
      paymentMethod: "CASH",
    };

    createBookingMutation.mutate(payload, {
      onSuccess: () => {
        message.success(t("Tạo lịch hẹn thành công!", "Booking created successfully!"));
        queryClient.invalidateQueries({ queryKey: ["bookings"] });
        form.resetFields();
        onCancel();
      },
      onError: (err: any) => {
        message.error(err?.response?.data?.message || t("Tạo lịch hẹn thất bại", "Failed to create booking"));
      }
    });
  };

  return (
    <Modal
      title={<span className="text-[22px] font-bold text-gray-800">{t("Tạo lịch hẹn tại quầy", "Create Counter Booking")}</span>}
      open={open}
      onCancel={onCancel}
      footer={null}
      width={700}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          serviceIds: []
        }}
        className="mt-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Customer Info */}
          <div className="flex flex-col">
            <h5 className="font-semibold text-gray-800 text-[16px] mb-4 mt-0">{t("Thông tin khách hàng", "Customer Information")}</h5>

            <Form.Item
              name="customerName"
              label={<span className="text-gray-600 font-medium">{t("Họ và tên", "Full Name")}</span>}
              rules={[{ required: true, message: t("Vui lòng nhập họ tên", "Please enter full name") }]}
              className="mb-4"
            >
              <Input size="large" placeholder={t("Nhập tên khách hàng", "Enter customer name")} className="rounded-lg" style={{ height: 44 }} />
            </Form.Item>

            <Form.Item
              name="customerPhone"
              label={<span className="text-gray-600 font-medium">{t("Số điện thoại", "Phone Number")}</span>}
              rules={[
                { required: true, message: t("Vui lòng nhập số điện thoại", "Please enter phone number") },
                { pattern: /^0[0-9]{9}$/, message: t("Số điện thoại không hợp lệ", "Invalid phone number") }
              ]}
              className="mb-4"
            >
              <Input size="large" placeholder={t("Nhập số điện thoại", "Enter phone number")} className="rounded-lg" style={{ height: 44 }} />
            </Form.Item>

            <Form.Item
              name="customerEmail"
              label={<span className="text-gray-600 font-medium">Email</span>}
              rules={[
                { type: "email", message: t("Email không hợp lệ", "Invalid email") }
              ]}
              className="mb-4"
            >
              <Input size="large" placeholder={t("Nhập email (tùy chọn)", "Enter email (optional)")} className="rounded-lg" style={{ height: 44 }} />
            </Form.Item>

            <Form.Item
              name="note"
              label={<span className="text-gray-600 font-medium">{t("Ghi chú", "Notes")}</span>}
              className="mb-0"
            >
              <Input.TextArea size="large" rows={2} placeholder={t("Yêu cầu thêm...", "Additional requests...")} className="rounded-lg resize-none" />
            </Form.Item>
          </div>

          {/* Booking Info */}
          <div className="flex flex-col">
            <h5 className="font-semibold text-gray-800 text-[16px] mb-4 m-0">{t("Dịch vụ và Thời gian", "Services & Schedule")}</h5>
            
            <Form.Item
              name="serviceIds"
              label={<span className="text-gray-600 font-medium">{t("Chọn dịch vụ", "Select Services")}</span>}
              rules={[{ required: true, message: t("Vui lòng chọn dịch vụ", "Please select services") }]}
              className="mb-4"
            >
              <Select
                size="large"
                mode="multiple"
                filterOption={(input, option) =>
                  (option?.label ?? "").toString().toLowerCase().includes(input.toLowerCase())
                }
                placeholder={t("Chọn dịch vụ", "Select services")}
                loading={isLoadingServices}
                style={{ minHeight: 44 }}
                options={services.map(s => {
                  const { disabled, reason } = isServiceDisabled(s, selectedServiceIds, services);
                  return {
                    value: s.id,
                    label: disabled && reason ? `${s.name} (${reason})` : s.name,
                    disabled: disabled && !selectedServiceIds.includes(s.id)
                  };
                })}
                onChange={(values: number[]) => {
                  form.setFieldValue("startTime", undefined);
                  form.setFieldValue("barberId", undefined);
                  const newValues = filterSelectedServiceIds(values, services);
                  if (values.length > 5 && newValues.length <= 5) {
                    message.warning(t("Chỉ được chọn tối đa 5 dịch vụ", "You can select up to 5 services"));
                  }
                  if (newValues.length !== values.length || JSON.stringify(newValues) !== JSON.stringify(values)) {
                    setTimeout(() => form.setFieldValue("serviceIds", newValues), 0);
                  }
                }}
                className="rounded-lg"
              />
            </Form.Item>

            <div className="grid grid-cols-2 gap-3">
              <Form.Item
                name="date"
                label={<span className="text-gray-600 font-medium">{t("Ngày hẹn", "Booking Date")}</span>}
                rules={[{ required: true, message: t("Chọn ngày", "Select a date") }]}
                className="mb-0"
              >
                <DatePicker 
                  size="large"
                  className="w-full rounded-lg" 
                  format="DD/MM/YYYY" 
                  style={{ height: 44 }}
                  disabledDate={(current) => {
                    const today = dayjs().startOf("day");
                    const maxDate = today.add(14, "day");
                    return current && (current < today || current > maxDate);
                  }}
                  onChange={() => {
                    form.setFieldValue("startTime", undefined);
                    form.setFieldValue("barberId", undefined);
                  }}
                />
              </Form.Item>

              <Form.Item
                name="startTime"
                label={<span className="text-gray-600 font-medium">{t("Giờ hẹn", "Booking Time")}</span>}
                rules={[{ required: true, message: t("Chọn giờ", "Select a time") }]}
                className="mb-0"
                validateStatus={selectedDate && !isFetchingSlots && !hasAvailableSlots ? "error" : ""}
                help={selectedDate && !isFetchingSlots && !hasAvailableSlots ? t("Không có giờ trống trong ngày này", "No available time slots on this date") : null}
              >
                <Select
                  size="large"
                  placeholder={
                    (!selectedDate) ? t("Chọn ngày trước", "Select a date first") :
                    isFetchingSlots ? t("Đang tải...", "Loading...") : 
                    !hasAvailableSlots ? t("Không có giờ trống", "No available slots") : t("Khung giờ", "Time slot")
                  }
                  loading={isFetchingSlots}
                  disabled={!selectedDate || isFetchingSlots || !hasAvailableSlots}
                  options={availableSlots.map((slot: any) => ({
                    value: slot.startTime,
                    label: slot.startTime,
                    disabled: !(slot.isAvailable === true || slot.is_available === true)
                  }))}
                  onChange={() => form.setFieldValue("barberId", undefined)}
                  notFoundContent={t("Không có khung giờ trống", "No available time slots")}
                  className="rounded-lg"
                  style={{ height: 44 }}
                />
              </Form.Item>
            </div>

            <Form.Item
              name="barberId"
              label={<span className="text-gray-600 font-medium block">{t("Chọn Barber (Thợ cắt)", "Select Barber")}</span>}
              rules={[{ required: true, message: t("Vui lòng chọn thợ", "Please select a barber") }]}
              validateStatus={selectedDate && selectedStartTime && !isFetchingBarbers && !hasAvailableBarbers ? "error" : ""}
              help={selectedDate && selectedStartTime && !isFetchingBarbers && !hasAvailableBarbers ? t("Không có thợ rảnh vào lúc này", "No barbers available at this time") : null}
              className="mt-4 mb-4"
            >
              <Select
                size="large"
                placeholder={
                  (!selectedStartTime) ? t("Chọn giờ hẹn trước", "Select booking time first") :
                  isFetchingBarbers ? t("Đang tìm thợ...", "Finding barbers...") :
                  !hasAvailableBarbers ? t("Không có thợ rảnh", "No barbers available") : t("Chọn thợ cắt tóc", "Select a barber")
                }
                loading={isFetchingBarbers}
                disabled={!selectedStartTime || isFetchingBarbers || !hasAvailableBarbers}
                options={availableBarbers.map((b: any) => ({
                  value: b.id,
                  label: b.name || b.fullName || b.full_name
                }))}
                className="rounded-lg"
                style={{ height: 44 }}
              />
            </Form.Item>

            <Form.Item
              name="voucherId"
              label={<span className="text-gray-600 font-medium">{t("Khuyến mãi (Tùy chọn)", "Promotion (Optional)")}</span>}
              className="mb-0"
            >
              <Select
                size="large"
                allowClear
                placeholder={t("Chọn voucher áp dụng", "Select a voucher to apply")}
                loading={isLoadingVouchers}
                options={(Array.isArray(vouchers) ? vouchers : []).map((v: any) => {
                  const isNotEligible = totalAmount < v.minOrderAmount;
                  const discountText = v.discountType === 'PERCENT' ? v.discountValue + '%' : v.discountValue.toLocaleString() + 'đ';
                  return {
                    value: v.id,
                    disabled: isNotEligible,
                    label: t(
                      `[${v.code}] ${v.name} - Giảm ${discountText} ${isNotEligible ? `(Tối thiểu ${v.minOrderAmount.toLocaleString()}đ)` : ''}`,
                      `[${v.code}] ${v.name} - ${discountText} off${isNotEligible ? ` (Min ${v.minOrderAmount.toLocaleString()}đ)` : ''}`
                    )
                  };
                })}
                className="rounded-lg"
                style={{ height: 44 }}
              />
            </Form.Item>

            {totalDuration > 0 && (
              <div className="mt-6 pt-4 border-t border-dashed border-gray-200">
                <div className="flex justify-between items-center mb-3 px-1">
                  <span className="text-gray-500 text-sm">{t("Thời gian ước tính:", "Estimated duration:")}</span>
                  <span className="font-semibold text-gray-800">{totalDuration} {t("phút", "min")}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between items-center mb-3 px-1">
                    <span className="text-gray-500 text-sm">{t("Giảm giá:", "Discount:")}</span>
                    <span className="font-semibold text-green-600">- {discountAmount.toLocaleString("vi-VN")} đ</span>
                  </div>
                )}
                <div className="flex justify-between items-center bg-[#F4F6F9] p-3 rounded-lg">
                  <span className="text-gray-700 font-medium">{t("Tổng thanh toán:", "Total payment:")}</span>
                  <span className="text-[#5D87FF] font-bold text-xl">{finalAmount.toLocaleString("vi-VN")} đ</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button size="large" className="rounded-lg" onClick={onCancel}>{t("Hủy bỏ", "Cancel")}</Button>
          <Button size="large" type="primary" htmlType="submit" className="bg-[#5D87FF] rounded-lg shadow-sm font-medium" loading={createBookingMutation.isPending}>
            {t("Xác nhận tạo lịch", "Confirm Booking")}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
