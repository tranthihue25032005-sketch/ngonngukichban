import { useState, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
    Tag,
    Timeline,
    Button,
    Space,
    Popconfirm,
   message,
    Divider,
    Table,
    Modal,
    Select,
    Alert,
    Spin,
    Avatar,
    Tooltip
} from "antd";
import {
    UserOutlined,
    ScissorOutlined,
    ClockCircleOutlined,
    ArrowLeftOutlined,
    EditOutlined,
    IdcardOutlined,
    DeleteOutlined
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import type { BookingStatus } from "../../types/booking";
import {
    BOOKING_STATUS_COLOR,
    BOOKING_STATUS_LABEL,
    PAYMENT_STATUS_COLOR,
    PAYMENT_STATUS_LABEL,
} from "../../lib/constants";
import {
    useBookingDetail,
    useUpdateBookingStatus,
    useCancelBooking,
    useUpdateBookingServices,
    useConfirmBookingProposal,
    useRejectBookingProposal,
    useConfirmReceptionistPayment,
} from "../../hooks/useBookings";
import { useAuth } from "../../contexts/AuthContext";
import { bookingService } from "../../services/booking.service";
import { paymentService } from "../../services/payment.service";
import { useBarbers } from "../../hooks/useEmployees";
import { useServices } from "../../hooks/useService";
import { formatVND } from "../../lib/helper";
import BarberScheduleModal from "../admin/booking/BarberScheduleModal";
import ReassignBarberModal from "../admin/booking/ReassignBarberModal";
import EarlyCheckinModal from "./modals/EarlyCheckinModal";
import LateCheckinModal from "./modals/LateCheckinModal";
import ModifyServicesModal from "./modals/ModifyServicesModal";
import CancelBookingModal from "./modals/CancelBookingModal";
import PaymentConfirmationModal from "./modals/PaymentConfirmationModal";
import { printInvoice } from "./printInvoice";
import { useLanguage, tl } from "../../contexts/LanguageContext";

const formatErrorMessageVN = (msg?: string) => {
    if (!msg) return tl("Đã xảy ra lỗi!", "An error occurred!");
    let res = String(msg);
    const statusMap: Record<string, string> = {
        PENDING_CONFIRMATION: tl("Chờ xác nhận", "Pending confirmation"),
        CONFIRMED: tl("Đã xác nhận", "Confirmed"),
        CHECKED_IN: tl("Đã có mặt", "Checked in"),
        IN_PROGRESS: tl("Đang phục vụ", "In progress"),
        COMPLETED: tl("Hoàn thành", "Completed"),
        CANCELLED: tl("Đã hủy", "Cancelled"),
        NO_SHOW: tl("Khách không đến", "No-show"),
        WAITING_DEPOSIT: tl("Chờ cọc", "Awaiting deposit"),
        UNPAID: tl("Chưa thanh toán", "Unpaid"),
        PAID: tl("Đã thanh toán", "Paid"),
    };
    Object.keys(statusMap).forEach(k => {
        res = res.replace(new RegExp(`\\b${k}\\b`, 'g'), statusMap[k]);
    });
    return res;
};



export default function SharedBookingDetail() {
    const { t, lang } = useLanguage();
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const isReceptionist = location.pathname.startsWith("/receptionist");
    const backPath = isReceptionist ? "/receptionist/bookings" : "/admin/bookings";
    const { user } = useAuth();
    const { data: booking, isLoading, refetch: refetchBooking } = useBookingDetail(Number(id));
    const { data: barbers = [] } = useBarbers();
    const updateStatusMutation = useUpdateBookingStatus();
    const cancelBookingMutation = useCancelBooking();
    const [cancelReason, setCancelReason] = useState("");
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [cancelInitiator, setCancelInitiator] = useState<"CUSTOMER" | "RECEPTIONIST" | "NO_SHOW">("CUSTOMER");
    const [pendingStatus, setPendingStatus] = useState<BookingStatus | null>(null);
    const [isStatusConfirmOpen, setIsStatusConfirmOpen] = useState(false);

    const depositVal = booking?.depositAmount || (booking as any)?.deposit_amount || 0;
    const { isBefore24h, diffHoursFormatted, calculatedRefund, isEligibleNoShow, diffMinutesFromStart } = useMemo(() => {
        if (!booking?.bookingDate) return { isBefore24h: true, diffHoursFormatted: "---", calculatedRefund: depositVal, isEligibleNoShow: false, diffMinutesFromStart: 0 };
        const apptTime = dayjs(`${booking.bookingDate}T${booking.startTime || "00:00"}`);
        const diffHrs = apptTime.diff(dayjs(), "hour", true);
        const before24 = diffHrs >= 24;
        const hrsStr = diffHrs > 0
            ? t(`Còn ${Math.floor(diffHrs)} giờ ${Math.round((diffHrs % 1) * 60)} phút`, `${Math.floor(diffHrs)}h ${Math.round((diffHrs % 1) * 60)}m remaining`)
            : t("Đã quá giờ hẹn", "Past appointment time");
        const diffMins = dayjs().diff(apptTime, "minute");
        const eligibleNoShow = diffMins >= 30;
        const refund = cancelInitiator === "RECEPTIONIST" ? depositVal : (cancelInitiator === "NO_SHOW" ? 0 : (before24 ? depositVal : 0));
        return { isBefore24h: before24, diffHoursFormatted: hrsStr, calculatedRefund: refund, isEligibleNoShow: eligibleNoShow, diffMinutesFromStart: diffMins };
    }, [booking, cancelInitiator, depositVal, lang]);

    const [barberModalMode, setBarberModalMode] = useState<"REASSIGN" | "RESCHEDULE">("REASSIGN");
    const [isBarberScheduleModalOpen, setIsBarberScheduleModalOpen] = useState(false);
    const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);

    const updateServicesMutation = useUpdateBookingServices();
    const confirmProposalMutation = useConfirmBookingProposal();
    const rejectProposalMutation = useRejectBookingProposal();
    const { data: allServices = [] } = useServices();
    const [isEarlyModalOpen, setIsEarlyModalOpen] = useState(false);
    const [isLateModalOpen, setIsLateModalOpen] = useState(false);
    const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);
    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
    
    // Thanh toán Lễ tân
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    // removed selectedPaymentMethod state
    const confirmPaymentMutation = useConfirmReceptionistPayment();

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Spin size="large" />
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <span className="text-gray-500">{t("Không tìm thấy thông tin lịch hẹn hoặc lịch hẹn không tồn tại.", "Booking details not found or this booking does not exist.")}</span>
                <Button onClick={() => navigate(backPath)}>{t("Quay lại danh sách", "Back to list")}</Button>
            </div>
        );
    }

    // --- KHỐI TÍNH TOÁN DỮ LIỆU DÙNG CHUNG CHO CẢ UI VÀ IN HÓA ĐƠN ---
    const isFullyPaidLocally = booking.status === "COMPLETED" && booking.paymentStatus === "PAID";
    const activeServicesList = booking.bookingServices || booking.services || [];
    const servicesSum = activeServicesList.reduce((acc: number, s: any) => acc + (Number(s.servicePrice || s.price || s.service?.price) || 0), 0) || 0;
    const rawTotal = booking.totalAmount || (booking as any).total_amount || 0;
    const originalPrice = servicesSum > 0 ? servicesSum : rawTotal;

    let computedDiscount = Number(booking.discountAmount || (booking as any).discount_amount) || 0;
    const v = booking.voucher || (booking as any).voucherInfo;
    if (computedDiscount === 0 && v && originalPrice > 0) {
        const discountType = v.discountType || v.discount_type;
        const discountValue = Number(v.discountValue || v.discount_value) || 0;
        const maxDiscount = Number(v.maxDiscountAmount || v.max_discount_amount || v.maxDiscount || v.max_discount) || 0;
        const minOrder = Number(v.minOrderAmount || v.min_order_amount || v.minOrder || v.min_order) || 0;

        if (originalPrice >= minOrder) {
            if (discountType === "FIXED") {
                computedDiscount = discountValue;
            } else if (discountType === "PERCENT" || discountType === "PERCENTAGE") {
                computedDiscount = (originalPrice * discountValue) / 100;
                if (maxDiscount > 0 && computedDiscount > maxDiscount) {
                    computedDiscount = maxDiscount;
                }
            }
            if (computedDiscount > originalPrice) {
                computedDiscount = originalPrice;
            }
        }
    }

    const finalPrice = Math.max(0, originalPrice - computedDiscount);
    const depositAmount = booking.depositAmount || (booking as any).deposit_amount || 0;
    
    // Tính tổng số tiền đã trả từ bảng payments
    let totalPaidFromPayments = 0;
    if (booking.payments && Array.isArray(booking.payments)) {
        totalPaidFromPayments = booking.payments
            .filter((p: any) => p.paymentStatus === 'SUCCESS')
            .reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);
    }
    
    let paidAmount = Math.max(depositAmount, totalPaidFromPayments);

    if (booking.paymentStatus === "PAID" || isFullyPaidLocally) {
        paidAmount = Math.max(finalPrice, paidAmount);
    }
    
    const previouslyPaid = Math.max(0, paidAmount - depositAmount);
    
    const calcRemainingAmount = Math.max(0, finalPrice - paidAmount);
    
    const successPayments = (booking.payments || []).filter((p: any) => p.paymentStatus === 'SUCCESS' && p.paymentType !== 'DEPOSIT');
    const methodSet = new Set(successPayments.map((p: any) => p.paymentMethod));
    const methodLabels: string[] = [];
    if (methodSet.has('CASH')) methodLabels.push(t('Tiền mặt', 'Cash'));
    if (methodSet.has('VNPAY') || methodSet.has('BANK_TRANSFER')) methodLabels.push(t('CK', 'Bank transfer'));
    if (methodSet.has('ZALOPAY')) methodLabels.push('ZaloPay');
    if (methodSet.has('WALLET')) methodLabels.push(t('Ví', 'Wallet'));
    const paymentMethodText = methodLabels.length > 0 ? methodLabels.join(' + ') : t('Chưa thanh toán', 'Unpaid');

    const handleUpdateStatus = (nextStatus: any) => {
        if (booking.paymentStatus === "WAITING_DEPOSIT" && !["CANCELLED", "NO_SHOW"].includes(nextStatus)) {
            message.error(t("Lịch hẹn đang chờ thanh toán cọc, không thể chuyển trạng thái. Vui lòng thanh toán cọc trước!", "This booking is awaiting deposit payment and cannot change status. Please complete the deposit first!"));
            return;
        }
        const statusLabel = BOOKING_STATUS_LABEL[nextStatus as BookingStatus] || nextStatus;
        updateStatusMutation.mutate(
            { id: booking.id, status: nextStatus },
            {
                onSuccess: () => {
                    message.success(t(`Cập nhật trạng thái lịch hẹn thành "${statusLabel}" thành công!`, `Successfully updated booking status to "${statusLabel}"!`));
                    refetchBooking();
                },
                onError: (err: any) => {
                    message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t("Cập nhật trạng thái thất bại!", "Failed to update status!")));
                },
            }
        );
    };

    const handleSmartCheckin = () => {
        if (booking?.paymentStatus === "WAITING_DEPOSIT") {
            message.error(t("Lịch hẹn đang chờ thanh toán cọc, không thể chuyển trạng thái. Vui lòng thanh toán cọc trước!", "This booking is awaiting deposit payment and cannot change status. Please complete the deposit first!"));
            return;
        }
        if (!booking?.bookingDate) {
            handleUpdateStatus("CHECKED_IN");
            return;
        }
        const apptTime = dayjs(`${booking.bookingDate}T${booking.startTime || "00:00"}`);
        const diffMinutes = apptTime.diff(dayjs(), "minute");
        
        if (diffMinutes > 15) {
            setIsEarlyModalOpen(true);
        } else if (diffMinutes < -15) {
            setIsLateModalOpen(true);
        } else {
            handleUpdateStatus("CHECKED_IN");
        }
    };

    const handleOpenModifyServices = () => {
        const currentIds = (booking?.bookingServices || booking?.services)?.map((s: any) => s.serviceId || s.service?.id || s.id) || (booking as any)?.service_ids || (booking as any)?.serviceIds || [];
        setSelectedServiceIds(currentIds);
        setIsModifyModalOpen(true);
    };

    const handleCancelBooking = () => {
        if (booking.status === "IN_PROGRESS") {
            message.error(t("Lịch hẹn đang trong quá trình phục vụ, không thể hủy!", "This booking is currently in progress and cannot be cancelled!"));
            return;
        }
        if (cancelInitiator === "NO_SHOW" && !isEligibleNoShow) {
            message.error(t(`Chưa quá thời gian hẹn 30 phút, không thể đánh dấu Khách hàng vắng mặt (hiện tại mới trễ ${Math.max(0, diffMinutesFromStart)} phút, cần tối thiểu 30 phút sau giờ hẹn)!`, `Cannot mark as No-show before 30 minutes past the appointment time (currently ${Math.max(0, diffMinutesFromStart)} min late; at least 30 min required)!`));
            return;
        }
        if (!cancelReason.trim()) {
            message.warning(t("Vui lòng nhập lý do hủy lịch hẹn", "Please enter a cancellation reason"));
            return;
        }
        const initiatorLabel = cancelInitiator === "CUSTOMER" ? "Khách hủy" : cancelInitiator === "NO_SHOW" ? "Khách vắng mặt" : "Quản trị viên / Lễ tân hủy";
        const fullReason = `[${initiatorLabel}] ${cancelReason.trim()}`;
        const canceledByRole = cancelInitiator === "CUSTOMER" ? "Khách hàng" : cancelInitiator === "NO_SHOW" ? "Lễ tân (Ghi nhận khách vắng mặt)" : "Lễ tân";
        cancelBookingMutation.mutate(
            { 
                id: booking.id, 
                reason: fullReason,
                refundAmount: calculatedRefund,
                canceledBy: canceledByRole
            },
            {
                onSuccess: () => {
                    const displayInitiatorLabel = cancelInitiator === "CUSTOMER" ? t("Khách hủy", "Customer cancelled") : cancelInitiator === "NO_SHOW" ? t("Khách vắng mặt", "No-show") : t("Quản trị viên / Lễ tân hủy", "Admin / Receptionist cancelled");
                    message.success(t(`Đã hủy lịch hẹn và xử lý hoàn cọc thành công (${displayInitiatorLabel} - Hoàn cọc: ${calculatedRefund.toLocaleString("vi-VN")} ₫)!`, `Booking cancelled and deposit refund processed (${displayInitiatorLabel} - Refund: ${calculatedRefund.toLocaleString("vi-VN")} ₫)!`));
                    setIsCancelModalOpen(false);
                    setCancelReason("");
                    refetchBooking();
                },
                onError: (err: any) => {
                    message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t("Hủy lịch hẹn thất bại!", "Failed to cancel booking!")));
                },
            }
        );
    };

    const handleConfirmPayment = async (payload: any) => {
        if (!booking) return;

        if (payload.payments && payload.payments.length === 1 && (payload.payments[0].method === "VNPAY" || payload.payments[0].method === "ZALOPAY")) {
            const method = payload.payments[0].method;
            const amount = payload.payments[0].amount;
            try {
                if ((payload.voucherId ?? null) !== ((booking.voucherId || (booking as any)?.voucherInfo?.id) ?? null)) {
                    await bookingService.updateBookingInfo(booking.id, { voucherId: payload.voucherId ?? null });
                }
                const payCode = `${booking.bookingCode || booking.id}_PAY_${Date.now().toString().slice(-6)}`;
                if (method === "ZALOPAY") {
                    await paymentService.payWithZaloPay({
                        amount: amount,
                        bookingCode: payCode,
                        onSuccess: () => {
                            message.success(t("Khách đã thanh toán ZaloPay thành công!", "Customer paid via ZaloPay successfully!"));
                            refetchBooking();
                        },
                    });
                    message.info(t("Đã mở trang thanh toán ZaloPay. Hệ thống sẽ tự báo khi khách thanh toán xong.", "ZaloPay payment page opened. The system will notify you once payment is completed."));
                    setIsPaymentModalOpen(false);
                    return;
                }
                const url = method === "VNPAY"
                    ? await bookingService.createPaymentUrl({
                        amount: amount,
                        bookingCode: payCode,
                        language: "vn",
                        returnUrl: window.location.origin + "/invoice-payment-result"
                    })
                    : await bookingService.createZaloPayUrl({
                        amount: amount,
                        bookingCode: payCode,
                    });
                window.open(url, '_blank');
                message.info(t(`Đã mở trang thanh toán ${method}. Vui lòng chờ khách hàng thanh toán xong.`, `${method} payment page opened. Please wait for the customer to complete payment.`));
                setIsPaymentModalOpen(false);
            } catch (err: any) {
                message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t(`Không thể tạo URL ${method}!`, `Unable to create ${method} payment URL!`)));
            }
            return;
        }

        const bankPayment = payload.payments?.find((p: any) => p.method === "BANK_TRANSFER");
        const cashPayment = payload.payments?.find((p: any) => p.method === "CASH");

        if (bankPayment && cashPayment) {
            Modal.confirm({
                title: t('Xác nhận thu tiền mặt', 'Confirm cash collection'),
                content: t('Vui lòng xác nhận bạn đã nhận tiền mặt từ khách hàng. Sau khi xác nhận, hệ thống sẽ mở mã QR ZaloPay cho phần chuyển khoản còn lại.', 'Please confirm you have received cash from the customer. Once confirmed, the system will open a ZaloPay QR code for the remaining transfer amount.'),
                okText: t('Xác nhận & Mở mã QR', 'Confirm & Open QR'),
                cancelText: t('Hủy', 'Cancel'),
                onOk: () => {
                    const checkoutPayload = {
                        ...payload,
                        paymentStatusAction: "PARTIAL",
                        payments: payload.payments.filter((p: any) => p.method !== "BANK_TRANSFER")
                    };
                    confirmPaymentMutation.mutate({
                        id: booking.id,
                        payload: checkoutPayload
                    }, {
                        onSuccess: async () => {
                            try {
                                const payCode = `${booking.bookingCode || booking.id}_PAY_${Date.now().toString().slice(-6)}`;
                                await paymentService.payWithZaloPay({
                                    amount: bankPayment.amount,
                                    bookingCode: payCode,
                                onSuccess: () => {
                                        message.success(t("Khách đã thanh toán ZaloPay thành công!", "Customer paid via ZaloPay successfully!"));
                                        refetchBooking();
                                    },
                                });
                                message.success(t("Đã lưu phần tiền mặt. Đang mở trang ZaloPay cho phần còn lại.", "Cash portion recorded. Opening ZaloPay for the remaining balance."));
                                setIsPaymentModalOpen(false);
                                refetchBooking();
                            } catch (err: any) {
                                message.error(t("Lỗi khi tạo URL ZaloPay!", "Failed to create ZaloPay URL!"));
                            }
                        },
                        onError: (err: any) => {
                            message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t("Lỗi ghi nhận tiền mặt!", "Failed to record cash payment!")));
                        }
                    });
                }
            });
            return;
        }

        if (payload.payments && payload.payments.some((p: any) => p.method === "CASH")) {
            Modal.confirm({
                title: t('Xác nhận thu tiền mặt', 'Confirm cash collection'),
                content: t('Vui lòng xác nhận bạn đã nhận đủ tiền mặt từ khách hàng.', 'Please confirm you have received the full cash amount from the customer.'),
                okText: t('Đã nhận đủ tiền', 'Cash received'),
                cancelText: t('Hủy', 'Cancel'),
                onOk: () => {
                    confirmPaymentMutation.mutate({
                        id: booking.id,
                        payload
                    }, {
                        onSuccess: () => {
                            message.success(t("Xác nhận thanh toán thành công! Đã ghi nhận.", "Payment confirmed and recorded successfully!"));
                            setIsPaymentModalOpen(false);
                            refetchBooking();
                        },
                        onError: (err: any) => {
                            message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t("Lỗi khi xác nhận thanh toán!", "Failed to confirm payment!")));
                        }
                    });
                }
            });
            return;
        }

        confirmPaymentMutation.mutate({
            id: booking.id,
            payload
        }, {
            onSuccess: () => {
                message.success(t("Thanh toán thành công!", "Payment successful!"));
                setIsPaymentModalOpen(false);
                refetchBooking();
            },
            onError: (err: any) => {
                message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t("Lỗi khi xác nhận thanh toán!", "Failed to confirm payment!")));
            }
        });
    };

    const handlePrintInvoice = () => {
        printInvoice(booking, user, {
            originalPrice,
            computedDiscount,
            depositAmount,
            calcRemainingAmount,
            isFullyPaidLocally,
            paymentMethodText
        });
    };

    const serviceColumns: ColumnsType<any> = [
        { 
            title: <span className="pl-4">{t("Tên dịch vụ", "Service name")}</span>, 
            key: "serviceName", 
            render: (_, record: any) => (
                <span className="font-medium text-gray-800 pl-4 block">
                    {record.service?.name || record.serviceName || record.name || t("Dịch vụ", "Service")}
                </span>
            ) 
        },
        { 
            title: t("Thời lượng", "Duration"), 
            key: "durationMinutes", 
            align: "center", 
            render: (_, record: any) => (
                <Tag color="blue">{record.service?.durationMinutes || record.durationMinutes || 30} {t("phút", "min")}</Tag>
            ) 
        },
        { 
            title: <span className="pr-4">{t("Giá", "Price")}</span>, 
            key: "price", 
            align: "right", 
            render: (_, record: any) => (
                <span className="font-semibold text-gray-700 pr-4 block">
                    {formatVND(record.price || record.servicePrice || record.service?.price || 0)}
                </span>
            ) 
        },
        {
            title: t("Thao tác", "Action"),
            key: "action",
            align: "center",
            width: 100,
            render: (_, record: any) => {
                const canModify = ["CONFIRMED", "CHECKED_IN", "IN_PROGRESS", "COMPLETED"].includes(booking.status) && !["PAID", "PARTIAL", "CUSTOMER_NOT_PAID"].includes(booking.paymentStatus);
                if (!canModify) return null;
                const svcId = record.serviceId || record.service?.id || record.id;
                return (
                    <Popconfirm
                        title={t("Xóa dịch vụ khỏi lịch hẹn?", "Remove service from booking?")}
                        description={t("Hệ thống sẽ tự động tính lại giá tiền và thời lượng.", "The system will automatically recalculate price and duration.")}
                        okText={t("Xóa", "Remove")}
                        cancelText={t("Hủy", "Cancel")}
                        okButtonProps={{ danger: true }}
                        onConfirm={() => {
                            const allActiveIds = (booking.bookingServices || booking.services || [])
                                .map((s: any) => s.serviceId || s.service?.id || s.id);
                            if (allActiveIds.length <= 1) {
                                message.warning(t("Không thể xóa dịch vụ cuối cùng của lịch hẹn! Hãy sử dụng chức năng Hủy lịch.", "Cannot remove the last service of the booking! Please use Cancel booking instead."));
                                return;
                            }
                            const nextIds = allActiveIds.filter((id: number) => id !== svcId);
                            updateServicesMutation.mutate(
                                { id: booking.id, serviceIds: nextIds },
                                {
                                    onSuccess: () => {
                                        message.success(t("Đã xóa dịch vụ thành công!", "Service removed successfully!"));
                                        refetchBooking();
                                    },
                                    onError: (err: any) => {
                                        message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t("Xóa dịch vụ thất bại!", "Failed to remove service!")));
                                    },
                                }
                            );
                        }}
                    >
                        <Tooltip title={t("Xóa dịch vụ này", "Remove this service")}>
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                size="small"
                                className="hover:bg-red-50 rounded-md transition-all"
                            />
                        </Tooltip>
                    </Popconfirm>
                );
            },
        },
    ];

    const timelineLogs = [...(booking.statusLogs || booking.logs || [])].sort((a: any, b: any) => {
        const timeA = new Date(a.changedAt || a.createdAt || a.created_at || 0).getTime();
        const timeB = new Date(b.changedAt || b.createdAt || b.created_at || 0).getTime();
        return timeB - timeA;
    });
    const timelineItems = timelineLogs.map((log: any) => {
        // Nếu BE hỗ trợ trả về actionType ("STATUS", "BARBER", "TIME"), ta sẽ dựa vào đó.
        // Tạm thời fallback đoán qua newStatus
        const actionType = log.actionType || (log.newStatus ? "STATUS" : "GENERAL");
        
        let title = "";
        let color = "gray";
        let content = null;

        if (actionType === "STATUS" || log.newStatus) {
            if (log.oldStatus && log.newStatus && log.oldStatus !== log.newStatus) {
                title = t(`Cập nhật trạng thái từ ${BOOKING_STATUS_LABEL[log.oldStatus as BookingStatus] || log.oldStatus} thành ${BOOKING_STATUS_LABEL[log.newStatus as BookingStatus] || log.newStatus}`, `Updated status from ${BOOKING_STATUS_LABEL[log.oldStatus as BookingStatus] || log.oldStatus} to ${BOOKING_STATUS_LABEL[log.newStatus as BookingStatus] || log.newStatus}`);
                color = BOOKING_STATUS_COLOR[log.newStatus as BookingStatus] || "blue";
            } else if (String(log.changeReason || "").toLowerCase().includes("dịch vụ")) {
                title = t("Thay đổi dịch vụ lịch hẹn", "Updated booking services");
                color = "purple";
            } else if (log.oldStatus && log.newStatus && log.oldStatus === log.newStatus) {
                title = t("Cập nhật thông tin lịch hẹn", "Updated booking information");
                color = "blue";
            } else {
                title = t(`Cập nhật trạng thái: ${BOOKING_STATUS_LABEL[log.newStatus as BookingStatus] || log.newStatus}`, `Status updated: ${BOOKING_STATUS_LABEL[log.newStatus as BookingStatus] || log.newStatus}`);
                color = BOOKING_STATUS_COLOR[log.newStatus as BookingStatus] || "blue";
            }
            content = null;
        } else if (actionType === "BARBER") {
            let oldName = "";
            let newName = "";

            const oldId = log.oldValue;
            let newId = log.newValue;

            if (typeof newId === "string" && newId.startsWith("Thợ ID: ")) {
                newId = Number(newId.replace("Thợ ID: ", "").trim());
            }

            if (oldId) {
                const oldB = barbers.find((b: any) => b.id === Number(oldId));
                if (oldB) oldName = (oldB as any).fullName || (oldB as any).employee?.user?.fullName || (oldB as any).name;
            }
            if (newId) {
                const newB = barbers.find((b: any) => b.id === Number(newId));
                if (newB) {
                    newName = (newB as any).fullName || (newB as any).employee?.user?.fullName || (newB as any).name;
                } else if (typeof log.newValue === "string") {
                    newName = log.newValue;
                }
            } else if (typeof log.newValue === "string") {
                newName = log.newValue; // fallback cho data cũ
            }

            if (oldName && newName) {
                title = t(`Chuyển Barber phụ trách từ barber ${oldName} thành barber ${newName}`, `Reassigned barber from ${oldName} to ${newName}`);
                content = null;
            } else {
                title = t(`Chuyển Barber phụ trách`, `Reassigned barber`);
                content = <div className="text-xs text-gray-500">{t("Thợ mới:", "New barber:")} <span className="font-medium text-gray-800">{newName || log.changeReason}</span></div>;
            }
            color = "orange";
        } else if (actionType === "TIME") {
            title = t("Dời lịch hẹn", "Rescheduled appointment");
            color = "cyan";
            content = <div className="text-xs text-gray-500">{t("Lịch mới:", "New schedule:")} <span className="font-medium text-gray-800">{log.newValue || log.changeReason}</span></div>;
        } else {
            title = log.actionName || t("Thao tác hệ thống", "System action");
            color = "blue";
        }

        const actorName = log.changerName || log.changedByUser?.fullName || log.changedBy || t("Hệ thống", "System");
        const actorRole = log.changedByRole || (log.changedByUser?.role === "ADMIN" ? t("Quản trị viên", "Administrator") : log.changedByUser?.role === "RECEPTIONIST" ? t("Lễ tân", "Receptionist") : log.changedByUser?.role === "CUSTOMER" ? t("Khách hàng", "Customer") : log.changedBy || "");
        const actorDisplay = actorRole && actorName && actorRole !== actorName ? `${actorRole} (${actorName})` : actorName;

        return {
            color,
            children: (
                <div className="flex flex-col gap-1.5 pb-4">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-800 text-sm">{title}</span>
                        <span className="text-gray-500 text-xs bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                           {dayjs(log.changedAt || log.createdAt || log.created_at).format("HH:mm - DD/MM/YYYY")}
                        </span>
                    </div>
                    {content}
                    
                    {/* KHU VỰC HIỂN THỊ TÀI KHOẢN THAO TÁC */}
                    <div className="text-gray-600 text-xs flex items-center gap-1.5 mt-0.5">
                        <span>{t("Người thực hiện:", "Performed by:")}</span> 
                        <span className="font-semibold text-blue-700 flex items-center gap-1">
                           <UserOutlined /> 
                           {actorDisplay}
                        </span>
                    </div>
                    
                    {log.changeReason && (
                        <div className="mt-1">
                            {actionType === "BARBER" ? (
                                <Tag color="orange" className="text-xs px-2.5 py-1 rounded-md font-medium m-0">
                                    ✂️ {t("Đổi thợ:", "Barber changed:")} {log.changeReason}
                                </Tag>
                            ) : actionType === "TIME" ? (
                                <Tag color="cyan" className="text-xs px-2.5 py-1 rounded-md font-medium m-0">
                                    ⏰ {t("Dời giờ:", "Rescheduled:")} {log.changeReason}
                                </Tag>
                            ) : log.newStatus === "CANCELLED" || String(log.changeReason).toLowerCase().includes("hủy") ? (
                                <Tag color="red" className="text-xs px-2.5 py-1 rounded-md font-medium m-0">
                                    ❌ {t("Lý do hủy:", "Cancellation reason:")} {log.changeReason}
                                </Tag>
                            ) : String(log.changeReason).toLowerCase().includes("dịch vụ") ? (
                                <Tag color="purple" className="text-xs px-2.5 py-1 rounded-md font-medium m-0 whitespace-normal">
                                    ✂️ {log.changeReason}
                                </Tag>
                            ) : (
                                <Tag color="blue" className="text-xs px-2.5 py-1 rounded-md font-medium m-0 whitespace-normal">
                                    ℹ️ {String(log.changeReason).startsWith("Ghi chú:")
                                        ? (lang === "en" ? `Note:${String(log.changeReason).slice("Ghi chú:".length)}` : log.changeReason)
                                        : `${t("Ghi chú:", "Note:")} ${log.changeReason}`}
                                </Tag>
                            )}
                        </div>
                    )}
                </div>
            ),
        };
    });


    // Using shared variables from top

    return (
        <div className="flex flex-col gap-3 max-w-6xl mx-auto w-full pt-4">
            {/* Header Navigate */}
            <div className="flex items-center gap-4 mb-1">
                <Button 
                    icon={<ArrowLeftOutlined style={{ fontSize: 18 }} />} 
                    onClick={() => navigate(backPath)} 
                    size="large"
                    className="bg-gray-100 hover:bg-gray-200 border-none rounded-xl flex items-center justify-center w-11 h-11 shrink-0" 
                />
                <div>
                    <h1 className="text-2xl font-bold m-0 text-gray-800 flex items-center gap-3">
                        {t("Chi tiết lịch hẹn", "Booking Details")} {booking.bookingCode || `#${booking.id}`}
                        <Tag color={BOOKING_STATUS_COLOR[booking.status]} className="m-0 text-[16px] px-3 py-1 rounded-md font-semibold">{BOOKING_STATUS_LABEL[booking.status]}</Tag>
                    </h1>
                    <span className="text-sm text-gray-500">{t("Tạo lúc:", "Created at:")} {dayjs(booking.createdAt).format("HH:mm - DD/MM/YYYY")}</span>
                </div>
            </div>

            {/* BANNERS ĐỀ XUẤT */}
            {(booking as any)?.proposal_status === "PENDING_CONFIRMATION" && (
                <div className="mb-6">
                    {(booking as any)?.proposal_type === "BARBER" && (
                        <Alert
                            message={t("Đang chờ khách hàng xác nhận đổi thợ", "Waiting for customer to confirm barber change")}
                            description={
                                <div>
                                    <p>{t("Khách hàng đang được yêu cầu xác nhận đổi thợ cắt tóc sang:", "The customer has been asked to confirm changing the barber to:")} <strong>{(booking as any)?.proposal_data?.pending_barber_name}</strong>.</p>
                                    <p className="text-xs text-gray-500 mt-1">{t("Hệ thống đã gửi thông báo đến khách hàng. Vui lòng chờ khách hàng Đồng ý hoặc Từ chối.", "A notification has been sent to the customer. Please wait for the customer to Accept or Decline.")}</p>
                                </div>
                            }
                            type="info"
                            showIcon
                            className="border-blue-300 bg-blue-50"
                        />
                    )}
                    {(booking as any)?.proposal_type === "RESCHEDULE" && (
                        <Alert
                            message={t("Đang chờ khách hàng xác nhận dời lịch", "Waiting for customer to confirm rescheduling")}
                            description={
                                <div>
                                    <p>{t("Khách hàng đang được yêu cầu xác nhận dời lịch sang:", "The customer has been asked to confirm rescheduling to:")} <strong>{(booking as any)?.proposal_data?.pending_start_time?.slice(0, 5)} {t("ngày", "on")} {(booking as any)?.proposal_data?.pending_date}</strong>.</p>
                                    <p className="text-xs text-gray-500 mt-1">{t("Hệ thống đã gửi thông báo đến khách hàng. Vui lòng chờ khách hàng Đồng ý hoặc Từ chối.", "A notification has been sent to the customer. Please wait for the customer to Accept or Decline.")}</p>
                                </div>
                            }
                            type="info"
                            showIcon
                            className="border-blue-300 bg-blue-50"
                        />
                    )}
                    {(booking as any)?.proposal_type === "CANCEL" && (
                        <Alert
                            message={t("Đang chờ khách hàng xác nhận hủy lịch", "Waiting for customer to confirm cancellation")}
                            description={
                                <div>
                                    <p>{t("Lễ tân đã đề xuất hủy lịch hẹn này với lý do:", "Receptionist has proposed cancelling this booking with reason:")} <strong>{(booking as any)?.proposal_data?.pending_cancel_reason}</strong>.</p>
                                    <p>{t("Số tiền cọc dự kiến hoàn lại:", "Estimated deposit refund:")} <strong>{((booking as any)?.proposal_data?.pending_refund_amount || 0).toLocaleString("vi-VN")} ₫</strong>.</p>
                                    <p className="text-xs text-gray-500 mt-1">{t("Hệ thống đã gửi thông báo đến khách hàng. Vui lòng chờ khách hàng Đồng ý hoặc Từ chối.", "A notification has been sent to the customer. Please wait for the customer to Accept or Decline.")}</p>
                                </div>
                            }
                            type="warning"
                            showIcon
                            className="border-yellow-300 bg-yellow-50"
                        />
                    )}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                {/* CỘT TRÁI (Main Content) */}
                <div className="lg:col-span-2 flex flex-col gap-2">
                    {/* Hàng 1: Thông tin Khách hàng & Tài khoản đặt */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3 flex flex-col gap-1.5">
                            <span className="text-xs font-semibold text-gray-400 flex items-center gap-1.5 uppercase tracking-wider">
                                <UserOutlined className="text-blue-500" /> {t("Thông tin khách hàng", "Customer Information")}
                            </span>
                            <span className="font-bold text-gray-800 text-lg">{booking.customerName || t("Khách hàng", "Customer")}</span>
                            <span className="text-gray-600 text-sm">{booking.customerPhone || t("Chưa cập nhật số điện thoại", "Phone number not provided")}</span>
                        </div>
                        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3 flex flex-col gap-1.5">
                            <span className="text-xs font-semibold text-gray-400 flex items-center gap-1.5 uppercase tracking-wider">
                                <IdcardOutlined className="text-purple-500" /> {t("Tài khoản đặt lịch", "Booking Account")}
                            </span>
                            <span className="font-bold text-gray-800 text-lg">
                                {booking.customer?.fullName || t("Khách vãng lai", "Walk-in customer")}
                            </span>
                            <span className="text-gray-600 text-sm">
                                {booking.customer?.email || t("Không có tài khoản / Khách tại quầy", "No account / Walk-in guest")}
                            </span>
                        </div>
                    </div>

                    {/* Hàng 2: Khung giờ phục vụ (Trái) & Barber phụ trách (Phải) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <ClockCircleOutlined className="text-blue-500 text-2xl bg-blue-50 p-3 rounded-xl" />
                                <div className="flex flex-col">
                                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Khung giờ phục vụ", "Service Time Slot")}</span>
                                    <span className="font-bold text-blue-600 text-lg">
                                        {booking.startTime?.slice(0, 5)} - {booking.endTime?.slice(0, 5)}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        {t("Ngày:", "Date:")} {dayjs(booking.bookingDate).format("DD/MM/YYYY")}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Avatar 
                                    src={booking.barber?.employee?.user?.avatarUrl || (booking.barber as any)?.avatarUrl} 
                                    icon={<UserOutlined />} 
                                    size={48} 
                                    className="bg-indigo-50 text-indigo-500 shrink-0 border border-indigo-100" 
                                />
                                <div className="flex flex-col">
                                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                                        <ScissorOutlined className="text-indigo-500" /> {t("Barber phụ trách", "Assigned Barber")}
                                    </span>
                                    <span className="font-bold text-gray-800 text-lg">
                                        {booking.barberName || booking.barber?.employee?.user?.fullName || t("Chưa phân công", "Unassigned")}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Dịch vụ */}
                    <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-base font-semibold text-gray-800 m-0">{t("Dịch vụ đã đặt", "Booked Services")}</h3>
                            {["CHECKED_IN", "IN_PROGRESS", "COMPLETED"].includes(booking.status) && !["PAID", "PARTIAL", "CUSTOMER_NOT_PAID"].includes(booking.paymentStatus) && (
                                <Button 
                                    type="primary" 
                                    size="middle"
                                    icon={<EditOutlined />} 
                                    className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-sm font-medium transition-transform duration-150 rounded-lg px-4" 
                                    onClick={handleOpenModifyServices}
                                >
                                    {t("Cập nhật dịch vụ", "Update services")}
                                </Button>
                            )}
                        </div>
                        <Table 
                            dataSource={booking.bookingServices || booking.services || []} 
                            columns={serviceColumns} 
                            rowKey="id" 
                            pagination={false} 
                            size="middle" 
                            bordered={false} 
                            className="border border-gray-100 rounded-lg overflow-hidden" 
                        />
                    </div>
                    {/* Box Timeline */}
                    <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3">
                        <h3 className="text-base font-semibold text-gray-800 mb-4">{t("Nhật ký xử lý", "Activity Log")}</h3>
                        {timelineItems.length > 0 ? (
                            <div className="max-h-64 overflow-y-auto pr-2">
                                <Timeline items={timelineItems} />
                            </div>
                        ) : (
                            <span className="text-sm text-gray-400 italic">{t("Chưa có bản ghi lịch sử logs nào.", "No activity logs yet.")}</span>
                        )}
                    </div>
                </div>
                {/* CỘT PHẢI (Sidebar / Actions) */}
                <div className="lg:col-span-1 flex flex-col gap-6 sticky top-24">

                    {/* Box Chi phí */}
                    <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3">
                        <div className="flex justify-between items-center mb-5">
                            <h3 className="text-base font-bold text-gray-800 m-0">
                                {t("Chi Phí và Thanh Toán", "Pricing & Payment")}
                            </h3>
                            {isFullyPaidLocally ? (
                                <Tag color={PAYMENT_STATUS_COLOR["PAID"]} className="m-0 font-medium px-3 py-1 rounded-md text-sm">{PAYMENT_STATUS_LABEL["PAID"]}</Tag>
                            ) : booking.paymentStatus === "UNPAID" && (!booking.depositAmount || booking.depositAmount === 0) ? (
                                <Tag color="default" className="m-0 font-medium px-3 py-1 rounded-md text-sm">{t("Chưa thanh toán", "Unpaid")}</Tag>
                            ) : booking.paymentStatus === "PAID" && booking.depositAmount && booking.depositAmount > 0 ? (
                                <span className="text-[#5cb85c] bg-[#f2fae7] border border-[#d6e9c6] font-medium px-3 py-1 rounded-md text-sm">{t("Đã thanh toán cọc", "Deposit paid")}</span>
                            ) : (
                                <Tag color={PAYMENT_STATUS_COLOR[booking.paymentStatus]} className="m-0 font-medium px-3 py-1 rounded-md text-sm">{PAYMENT_STATUS_LABEL[booking.paymentStatus]}</Tag>
                            )}
                        </div>
                        <div className="flex flex-col gap-3.5">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-600">{t("Tạm tính (Giá gốc):", "Subtotal (Original):")}</span>
                                <span className="font-semibold text-gray-800">{formatVND(originalPrice)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-600">{t("Voucher áp dụng:", "Applied voucher:")}</span>
                                <Tag color={booking.voucher?.code || (booking as any).voucherCode ? "green" : "default"} className="m-0 font-medium">
                                    {booking.voucher?.code || (booking as any).voucherCode || t("Không sử dụng", "Not used")}
                                </Tag>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-600">{t("Giảm giá (Voucher):", "Discount (Voucher):")}</span>
                                <span className="font-semibold text-green-600">-{formatVND(computedDiscount)}</span>
                            </div>
                            <div className="flex justify-between items-center text-base">
                                <span className="text-gray-700 font-medium">{t("Tổng thanh toán:", "Total amount:")}</span>
                                <span className="font-bold text-gray-900">{formatVND(finalPrice)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-600">{t("Tiền đặt cọc (30%):", "Deposit (30%):")}</span>
                                <span className="font-semibold text-gray-900">{formatVND(depositAmount)}</span>
                            </div>
                            {isFullyPaidLocally ? (
                                <>
                                    <div className="border-t border-dashed border-gray-200 my-1" />
                                    <div className="flex justify-between items-center">
                                        <span className="font-semibold text-gray-800 text-base">{t(`Số tiền khách đã thanh toán (${paymentMethodText}):`, `Amount paid (${paymentMethodText}):`)}</span>
                                        <span className="font-bold text-blue-600 text-xl">
                                            {formatVND(Math.max(0, finalPrice - depositAmount))}
                                        </span>
                                    </div>
                                </>
                            ) : calcRemainingAmount > 0 && (
                                <>
                                    <div className="border-t border-dashed border-gray-200 my-1" />
                                    <div className="flex justify-between items-center">
                                        <span className="font-semibold text-gray-800 text-base">{t("Cần thanh toán thêm:", "Remaining balance:")}</span>
                                        <span className="font-bold text-gray-900 text-xl">
                                            {formatVND(calcRemainingAmount)}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                    {/* Banner chờ xác nhận đề xuất */}
                    {((booking as any).proposalStatus === "PENDING_CONFIRMATION" || (booking as any).proposal_status === "PENDING_CONFIRMATION") && (() => {
                        const pType = (booking as any).proposalType || (booking as any).proposal_type;
                        const pData = (booking as any).proposalData || (booking as any).proposal_data || {};
                        return (
                            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 shadow-sm">
                                <div className="flex items-center gap-2 text-amber-800 font-semibold mb-2 text-sm">
                                    <span> {t(`ĐANG CHỜ KHÁCH HÀNG XÁC NHẬN THAY ĐỔI (${pType})`, `AWAITING CUSTOMER CONFIRMATION (${pType})`)}</span>
                                </div>
                                <div className="text-gray-700 text-xs mb-3 leading-relaxed">
                                    {pType === "BARBER" && (
                                        <span>• {t("Đề xuất đổi thợ cắt tóc thành:", "Proposed barber change to:")} <strong className="font-semibold">{pData.pending_barber_name || t(`Thợ ID ${pData.pending_barber_id}`, `Barber ID ${pData.pending_barber_id}`)}</strong></span>
                                    )}
                                    {pType === "RESCHEDULE" && (
                                        <span>• {t("Đề xuất dời lịch hẹn sang:", "Proposed reschedule to:")} <strong className="font-semibold">{t(`Khung giờ ${pData.pending_start_time?.slice(0,5)} ngày ${pData.pending_date}`, `Slot ${pData.pending_start_time?.slice(0,5)} on ${pData.pending_date}`)}</strong></span>
                                    )}
                                    {pType === "CANCEL" && (
                                        <span>
                                            • {t("Đề xuất hủy lịch hẹn.", "Proposed booking cancellation.")}<br/>
                                            • {t("Lý do:", "Reason:")} <strong>{pData.pending_cancel_reason || t("Lễ tân đề xuất hủy", "Receptionist proposed cancellation")}</strong><br/>
                                            • {t("Hoàn tiền cọc dự kiến:", "Estimated deposit refund:")} <strong className="text-red-600">{(pData.pending_refund_amount || 0).toLocaleString("vi-VN")} ₫</strong>
                                        </span>
                                    )}
                                </div>
                                <div className="text-amber-800 text-xs font-medium italic mb-3">
                                    * {t("Cần có sự đồng ý từ khách hàng", "Customer approval is required")}
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Popconfirm
                                        title={t("Xác nhận đề xuất thay đổi?", "Confirm change proposal?")}
                                        description={t("Bạn chắc chắn đã trao đổi với khách hàng rồi chứ?", "Are you sure you have already discussed this with the customer?")}
                                        onConfirm={() => confirmProposalMutation.mutate(booking.id, {
                                            onSuccess: () => {
                                                message.success(t("Đã xác nhận thay đổi!", "Change confirmed!"));
                                                refetchBooking();
                                            }
                                        })}
                                        okText={t("Đồng ý", "Confirm")}
                                        cancelText={t("Đóng", "Close")}
                                    >
                                        <Button 
                                            size="small" 
                                            type="primary" 
                                            className="bg-amber-600 hover:bg-amber-700 font-medium"
                                            loading={confirmProposalMutation.isPending}
                                        >
                                            {t("Xác nhận", "Confirm")}
                                        </Button>
                                    </Popconfirm>
                                    <Popconfirm
                                        title={t("Hủy đề xuất thay đổi?", "Cancel change proposal?")}
                                        description={t("Bạn chắc chắn muốn hủy đề xuất này chứ?", "Are you sure you want to cancel this proposal?")}
                                        onConfirm={() => rejectProposalMutation.mutate({ id: booking.id, reason: "Lễ tân hủy đề xuất" }, {
                                            onSuccess: () => {
                                                message.success(t("Đã hủy đề xuất thay đổi!", "Change proposal cancelled!"));
                                                refetchBooking();
                                            }
                                        })}
                                        okText={t("Đồng ý", "Confirm")}
                                        cancelText={t("Đóng", "Close")}
                                    >
                                        <Button 
                                            size="small" 
                                            danger
                                            loading={rejectProposalMutation.isPending}
                                        >
                                            {t("Hủy đề xuất", "Cancel proposal")}
                                        </Button>
                                    </Popconfirm>
                                </div>
                            </div>
                        );
                    })()}
                    {/* Box Tác vụ */}
                    {booking.status !== "CANCELLED" && (
                        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-3">
                            <h3 className="text-base font-semibold text-gray-800 mb-4">{t("Điều hành tác vụ", "Booking Actions")}</h3>
                            <Space direction="vertical" className="w-full gap-3">
                                {booking.status === "PENDING_CONFIRMATION" && (
                                    <Popconfirm
                                        title={t("Xác nhận lịch hẹn", "Confirm booking")}
                                        description={t("Bạn có chắc chắn muốn xác nhận lịch hẹn này?", "Are you sure you want to confirm this booking?")}
                                        onConfirm={() => handleUpdateStatus("CONFIRMED")}
                                        okText={t("Xác nhận", "Confirm")}
                                        cancelText={t("Hủy", "Cancel")}
                                        okButtonProps={{ className: "bg-green-600" }}
                                    >
                                        <Button block type="primary" className="bg-green-600 hover:bg-green-700 h-10 font-medium rounded-lg">{t("Xác nhận lịch", "Confirm booking")}</Button>
                                    </Popconfirm>
                                )}
                                {booking.status === "CONFIRMED" && (
                                    <Button 
                                        block 
                                        type="primary" 
                                        onClick={handleSmartCheckin} 
                                        className="bg-cyan-600 hover:bg-cyan-700 h-10 font-medium rounded-lg"
                                    >
                                        {t("Khách Check-in", "Check in customer")}
                                    </Button>
                                )}
                                {booking.status === "CHECKED_IN" && (
                                    <Popconfirm
                                        title={t("Bắt đầu phục vụ", "Start service")}
                                        description={t("Chuyển trạng thái sang Đang phục vụ?", "Change status to In progress?")}
                                        onConfirm={() => handleUpdateStatus("IN_PROGRESS")}
                                        okText={t("Bắt đầu", "Start")}
                                        cancelText={t("Hủy", "Cancel")}
                                        okButtonProps={{ className: "bg-blue-600" }}
                                    >
                                        <Button block type="primary" className="bg-blue-600 hover:bg-blue-700 h-10 font-medium rounded-lg">{t("Chuẩn bị phục vụ", "Start service")}</Button>
                                    </Popconfirm>
                                )}
                                {/* Hoàn thành phục vụ: Dành cho mọi đơn đang IN_PROGRESS */}
                                {booking.status === "IN_PROGRESS" && (
                                    <Popconfirm
                                        title={t("Hoàn thành dịch vụ", "Complete service")}
                                        description={t("Xác nhận thợ đã hoàn thành xong dịch vụ cho khách hàng?", "Confirm that the barber has finished serving the customer?")}
                                        onConfirm={() => handleUpdateStatus("COMPLETED")}
                                        okText={t("Hoàn thành", "Complete")}
                                        cancelText={t("Hủy", "Cancel")}
                                        okButtonProps={{ className: "bg-green-600" }}
                                    >
                                        <Button block type="primary" className="bg-green-600 hover:bg-green-700 h-10 font-medium rounded-lg">{t("Hoàn thành dịch vụ", "Complete service")}</Button>
                                    </Popconfirm>
                                )}
                                {/* Thanh toán ngay: Chỉ hiện khi đơn đã COMPLETED và chưa thanh toán hết */}
                                {booking.status === "COMPLETED" && !isFullyPaidLocally && booking.paymentStatus !== "PAID" && (
                                    <Button block type="primary" className="bg-green-600 hover:bg-green-700 h-10 font-medium rounded-lg" onClick={() => setIsPaymentModalOpen(true)}>💳 {t("Thanh toán ngay", "Pay now")}</Button>
                                )}
                                {booking.status === "COMPLETED" && (isFullyPaidLocally || booking.paymentStatus === "PAID") && (
                                    <Button block type="dashed" className="border-gray-300 hover:border-gray-400 h-10 font-medium rounded-lg" onClick={handlePrintInvoice}>🖨️ {t("In hóa đơn", "Print invoice")}</Button>
                                )}
                                {["PENDING_CONFIRMATION", "CONFIRMED", "CHECKED_IN", "IN_PROGRESS"].includes(booking.status) && (
                                    <div className="grid grid-cols-2 gap-2 mt-1">
                                        <Button 
                                            block 
                                            onClick={() => { setIsReassignModalOpen(true); }} 
                                            className="border-blue-500 text-blue-600 hover:bg-blue-50 font-medium h-10 rounded-lg"
                                        >
                                            {t("Đổi Barber", "Change barber")}
                                        </Button>
                                        {["PENDING_CONFIRMATION", "CONFIRMED"].includes(booking.status) ? (
                                            <Button 
                                                block 
                                                onClick={() => { setBarberModalMode("RESCHEDULE"); setIsBarberScheduleModalOpen(true); }} 
                                                className="border-orange-500 text-orange-600 hover:bg-orange-50 font-medium h-10 rounded-lg"
                                            >
                                                {t("Dời giờ", "Reschedule")}
                                            </Button>
                                        ) : (
                                            <Button 
                                                block 
                                                disabled
                                                className="border-gray-200 text-gray-400 font-medium h-10 rounded-lg"
                                                title={t("Không áp dụng Dời giờ cho khách đã Check-in / Đang phục vụ", "Rescheduling is not available for Checked-in / In-progress bookings")}
                                            >
                                                {t("Dời giờ", "Reschedule")}
                                            </Button>
                                        )}
                                    </div>
                                )}

                                <Divider className="my-2" />
                                <Popconfirm
                                    title={t("Xác nhận ép đổi trạng thái", "Confirm status override")}
                                    description={pendingStatus ? t(`Bạn có chắc chắn muốn chuyển trạng thái sang "${BOOKING_STATUS_LABEL[pendingStatus] || pendingStatus}" không?`, `Are you sure you want to change the status to "${BOOKING_STATUS_LABEL[pendingStatus] || pendingStatus}"?`) : ""}
                                    open={isStatusConfirmOpen}
                                    onConfirm={() => {
                                        if (pendingStatus) handleUpdateStatus(pendingStatus);
                                        setIsStatusConfirmOpen(false);
                                        setPendingStatus(null);
                                    }}
                                    onCancel={() => {
                                        setIsStatusConfirmOpen(false);
                                        setPendingStatus(null);
                                    }}
                                    onOpenChange={(newOpen) => {
                                        if (!newOpen) {
                                            setIsStatusConfirmOpen(false);
                                            setPendingStatus(null);
                                        }
                                    }}
                                    okText={t("Xác nhận", "Confirm")}
                                    cancelText={t("Hủy", "Cancel")}
                                    okButtonProps={{ className: "bg-blue-600" }}
                                >
                                    <Select
                                        placeholder={t("Ép trạng thái (Sự cố)", "Force status (Fallback)")}
                                        className="w-full h-10"
                                        value={booking.status}
                                        onChange={(value) => {
                                            if (value === booking.status) return;
                                            setPendingStatus(value as BookingStatus);
                                            setIsStatusConfirmOpen(true);
                                        }}
                                        options={[
                                            { value: "PENDING_CONFIRMATION", label: t("Chờ xác nhận", "Pending confirmation") },
                                            { value: "CONFIRMED", label: t("Đã xác nhận", "Confirmed") },
                                            { value: "CHECKED_IN", label: t("Đã check-in", "Checked in") },
                                            { value: "IN_PROGRESS", label: t("Đang phục vụ", "In progress") },
                                            { value: "COMPLETED", label: t("Hoàn thành", "Completed") },
                                            { value: "NO_SHOW", label: t("Khách không đến", "No-show") },
                                        ]}
                                    />
                                </Popconfirm>
                                {booking.status !== "IN_PROGRESS" && booking.status !== "COMPLETED" && (
                                    <Button danger type="dashed" block className="h-10 mt-2 font-medium rounded-lg" onClick={() => setIsCancelModalOpen(true)}>{t("Hủy lịch hẹn", "Cancel booking")}</Button>
                                )}
                            </Space>
                        </div>
                    )}
                    {/* Note */}
                    {booking.note && booking.note !== "Tạo bởi lễ tân" && (
                        <div className="border border-amber-100 rounded-xl p-4 bg-amber-50">
                            <span className="text-sm font-semibold text-amber-800 block mb-1">{t("Ghi chú của khách:", "Customer note:")}</span>
                            <p className="text-gray-700 text-base m-0 italic">"{booking.note}"</p>
                        </div>
                    )}
                </div>
            </div>

            <BarberScheduleModal
                open={isBarberScheduleModalOpen}
                onClose={() => setIsBarberScheduleModalOpen(false)}
                booking={booking}
                mode={barberModalMode}
                onSuccess={() => refetchBooking()}
            />

            <ReassignBarberModal
                open={isReassignModalOpen}
                onClose={() => setIsReassignModalOpen(false)}
                booking={booking}
                onSuccess={() => refetchBooking()}
            />

            <EarlyCheckinModal
                isOpen={isEarlyModalOpen}
                onClose={() => setIsEarlyModalOpen(false)}
                onCheckin={() => {
                    setIsEarlyModalOpen(false);
                    handleUpdateStatus("CHECKED_IN");
                }}
                onStartService={() => {
                    setIsEarlyModalOpen(false);
                    handleUpdateStatus("IN_PROGRESS");
                }}
                customerName={booking.customerName || booking.customer?.fullName || t("Khách vãng lai", "Walk-in customer")}
                barberName={booking.barberName || booking.barber?.employee?.user?.fullName || "—"}
            />

            <LateCheckinModal
                isOpen={isLateModalOpen}
                onClose={() => setIsLateModalOpen(false)}
                onCheckin={() => {
                    setIsLateModalOpen(false);
                    handleUpdateStatus("CHECKED_IN");
                }}
                onModifyServices={() => {
                    setIsLateModalOpen(false);
                    handleOpenModifyServices();
                }}
                onReassignBarber={() => {
                    setIsLateModalOpen(false);
                    setIsReassignModalOpen(true);
                }}
                onReschedule={() => {
                    setIsLateModalOpen(false);
                    setBarberModalMode("RESCHEDULE");
                    setIsBarberScheduleModalOpen(true);
                }}
                onNoShow={() => {
                    setIsLateModalOpen(false);
                    handleUpdateStatus("NO_SHOW");
                }}
                customerName={booking.customerName || booking.customer?.fullName || t("Khách vãng lai", "Walk-in customer")}
                barberName={booking.barberName || booking.barber?.employee?.user?.fullName || "❓"}
                lateMinutes={
                    booking?.bookingDate 
                        ? Math.max(0, dayjs().diff(dayjs(`${booking.bookingDate}T${booking.startTime || "00:00"}`), "minute")) 
                        : 0
                }
            />

            <ModifyServicesModal
                isOpen={isModifyModalOpen}
                onClose={() => setIsModifyModalOpen(false)}
                onConfirm={() => {
                    if (selectedServiceIds.length === 0) {
                        message.warning(t("Vui lòng chọn ít nhất 1 dịch vụ!", "Please select at least 1 service!"));
                        return;
                    }
                    updateServicesMutation.mutate(
                        { id: booking.id, serviceIds: selectedServiceIds },
                        {
                            onSuccess: () => {
                                message.success(t("Đã cập nhật danh sách dịch vụ thành công!", "Service list updated successfully!"));
                                setIsModifyModalOpen(false);
                                refetchBooking();
                            },
                            onError: (err: any) => {
                                message.error(formatErrorMessageVN(err?.response?.data?.message || err?.message || t("Cập nhật dịch vụ thất bại!", "Failed to update services!")));
                            },
                        }
                    );
                }}
                isPending={updateServicesMutation.isPending}
                bookingCode={booking.bookingCode || booking.id}
                allServices={allServices}
                selectedServiceIds={selectedServiceIds}
                setSelectedServiceIds={setSelectedServiceIds}
            />

            <CancelBookingModal
                isOpen={isCancelModalOpen}
                onClose={() => setIsCancelModalOpen(false)}
                onConfirm={handleCancelBooking}
                isPending={cancelBookingMutation.isPending}
                cancelInitiator={cancelInitiator}
                setCancelInitiator={setCancelInitiator}
                cancelReason={cancelReason}
                setCancelReason={setCancelReason}
                booking={booking}
                diffHoursFormatted={diffHoursFormatted}
                isBefore24h={isBefore24h}
                diffMinutesFromStart={diffMinutesFromStart}
                isEligibleNoShow={isEligibleNoShow}
                calculatedRefund={calculatedRefund}
            />

            <PaymentConfirmationModal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                onConfirm={handleConfirmPayment}
                isPending={confirmPaymentMutation.isPending}
                finalPrice={finalPrice}
                paidAmount={paidAmount}
                depositAmount={depositAmount}
                previouslyPaid={previouslyPaid}
                calcRemainingAmount={calcRemainingAmount}
                initialVoucherId={booking?.voucherId || (booking as any)?.voucherInfo?.id}
                initialVoucherCode={booking?.voucher?.code || (booking as any)?.voucherInfo?.code}
                bookingId={booking?.id}
                customerId={booking?.customerId}
                bookingCode={booking?.bookingCode}
            />
        </div>
    )
}