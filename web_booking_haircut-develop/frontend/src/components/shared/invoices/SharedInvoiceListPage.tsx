import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Table,
  Tag,
  Input,
  DatePicker,
  Button,
  Card,
  Typography,
  Modal,
  Select,
  message
} from "antd";
import { SearchOutlined, EyeOutlined, WalletOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useInvoices } from "../../../hooks/useInvoices";
import { useConfirmReceptionistPayment } from "../../../hooks/useBookings";
import { paymentService } from "../../../services/payment.service";
import { PAYMENT_STATUS_LABEL, PAYMENT_STATUS_COLOR } from "../../../lib/constants";
import InvoiceDetailModal from "../../../components/admin/invoices/InvoiceDetailModal";
import PaymentConfirmationModal from "../../../components/bookings/modals/PaymentConfirmationModal";
import { formatVND, calculateBookingDiscountAndTotal } from "../../../lib/helper";
import axiosClient from "../../../api/axiosClient";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage, tl } from "../../../contexts/LanguageContext";

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

export default function SharedInvoiceListPage() {
  const { t } = useLanguage();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string>("");

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isCalledRef = useRef(false);

  useEffect(() => {
    const vnpResponseCode = searchParams.get("vnp_ResponseCode");
    const zalopayStatus = searchParams.get("status");
    const apptransid = searchParams.get("apptransid");

    if (vnpResponseCode && !isCalledRef.current) {
      isCalledRef.current = true;
      const verifyVNPay = async () => {
        try {
          const verifyRes = await axiosClient.get(`/payment/vnpay_return${window.location.search}`);
          if (verifyRes.data.code === "00") {
            message.success(tl("Thanh toán VNPay thành công!", "VNPay payment successful!"));
          } else {
            message.error(tl("Thanh toán VNPay thất bại hoặc bị hủy!", "VNPay payment failed or was cancelled!"));
          }
        } catch (e) {
          message.error(tl("Lỗi xác thực VNPay với hệ thống!", "Error verifying VNPay payment with the server!"));
        } finally {
          navigate(window.location.pathname, { replace: true });
          await queryClient.refetchQueries({ queryKey: ["invoices"] });
        }
      };
      verifyVNPay();
    } else if (apptransid && !isCalledRef.current) {
      isCalledRef.current = true;
      const bookingCode = searchParams.get("booking_code") || "";
      const verifyZaloPay = async () => {
        try {
          const verifyRes = await axiosClient.post("/payment/zalopay_check_status", {
            app_trans_id: apptransid,
            bookingCode: bookingCode
          });
          if (verifyRes.data.code === "00") {
            message.success(tl("Thanh toán ZaloPay thành công!", "ZaloPay payment successful!"));
          } else {
            message.error(tl("Thanh toán ZaloPay thất bại hoặc bị hủy!", "ZaloPay payment failed or was cancelled!"));
          }
        } catch (e) {
          message.error(tl("Lỗi xác thực ZaloPay với hệ thống!", "Error verifying ZaloPay payment with the server!"));
        } finally {
          navigate(window.location.pathname, { replace: true });
          await queryClient.refetchQueries({ queryKey: ["invoices"] });
        }
      };
      verifyZaloPay();
    }
  }, [searchParams, navigate, queryClient]);

  const queryParams = useMemo(() => {
    const params: any = {
      page: currentPage,
      limit: pageSize,
    };
    if (searchText) params.search = searchText;
    if (paymentStatus) params.paymentStatus = paymentStatus;
    if (dateRange && dateRange[0] && dateRange[1]) {
      params.startDate = dateRange[0].format("YYYY-MM-DD");
      params.endDate = dateRange[1].format("YYYY-MM-DD");
    }
    return params;
  }, [currentPage, pageSize, searchText, paymentStatus, dateRange]);

  const { data: result, isLoading } = useInvoices(queryParams);
  const invoices = result?.invoices || [];
  const totalItems = result?.totalItems || 0;

  const [invoiceIdToPrint, setInvoiceIdToPrint] = useState<number | null>(null);
  
  // Payment Modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  // removed paymentMethod
  
  const { mutate: confirmPayment, isPending: isConfirming } = useConfirmReceptionistPayment();

  const handleOpenPayment = (invoice: any) => {
    setSelectedInvoice(invoice);
    // removed setPaymentMethod
    setIsPaymentModalOpen(true);
  };

  const handleConfirmPayment = async (payload: any) => {
    if (!selectedInvoice || !selectedInvoice.booking) return;

    if (payload.payments && payload.payments.length === 1 && (payload.payments[0].method === "VNPAY" || payload.payments[0].method === "ZALOPAY")) {
      const method = payload.payments[0].method;
      const amount = payload.payments[0].amount;
      try {
        if ((payload.voucherId ?? null) !== (selectedInvoice.booking?.voucherId ?? null)) {
          await axiosClient.put(`/bookings/${selectedInvoice.booking.id}/info`, { voucherId: payload.voucherId ?? null });
        }
        if (method === "ZALOPAY") {
          await paymentService.payWithZaloPay({
            amount: amount,
            bookingCode: selectedInvoice.booking.bookingCode + '_PAY_FINAL',
            onSuccess: () => {
              message.success(t("Khách đã thanh toán ZaloPay thành công!", "Customer paid via ZaloPay successfully!"));
              queryClient.invalidateQueries({ queryKey: ["invoices"] });
            },
          });
          message.info(t("Đã mở trang thanh toán ZaloPay. Hệ thống sẽ tự báo khi khách thanh toán xong.", "ZaloPay payment page opened. The system will notify you once payment is completed."));
          setIsPaymentModalOpen(false);
          return;
        }
        const paymentUrl = method === "VNPAY"
          ? await paymentService.createPaymentUrl({
              amount: amount,
              bookingCode: selectedInvoice.booking.bookingCode + '_PAY_FINAL',
              returnUrl: `${window.location.origin}${window.location.pathname}`,
            })
          : await paymentService.createZaloPayUrl({
              amount: amount,
              bookingCode: selectedInvoice.booking.bookingCode + '_PAY_FINAL',
              returnUrl: `${window.location.origin}${window.location.pathname}`,
            });
        window.location.href = paymentUrl;
      } catch (error) {
        message.error(t("Lỗi tạo mã thanh toán ", "Error creating payment link for ") + method);
      }
      return;
    }

    const bankPayment = payload.payments?.find((p: any) => p.method === "BANK_TRANSFER");
    const cashPayment = payload.payments?.find((p: any) => p.method === "CASH");

    if (bankPayment && cashPayment) {
      Modal.confirm({
        title: t('Xác nhận thu tiền mặt', 'Confirm cash collection'),
        content: t('Vui lòng xác nhận bạn đã nhận tiền mặt từ khách hàng. Sau khi xác nhận, hệ thống sẽ chuyển hướng sang ZaloPay để thanh toán phần chuyển khoản còn lại.', 'Please confirm you have received cash from the customer. Once confirmed, the system will redirect to ZaloPay for the remaining transfer amount.'),
        okText: t('Xác nhận & Mở ZaloPay', 'Confirm & Open ZaloPay'),
        cancelText: t('Hủy', 'Cancel'),
        onOk: () => {
          const checkoutPayload = {
            ...payload,
            paymentStatusAction: "PARTIAL",
            payments: payload.payments.filter((p: any) => p.method !== "BANK_TRANSFER")
          };
          confirmPayment(
            { id: selectedInvoice.booking.id, payload: checkoutPayload },
            {
              onSuccess: async () => {
                try {
                  await paymentService.payWithZaloPay({
                    amount: bankPayment.amount,
                    bookingCode: selectedInvoice.booking.bookingCode + '_PAY_FINAL',
                    onSuccess: () => {
                      message.success(t("Khách đã thanh toán ZaloPay thành công!", "Customer paid via ZaloPay successfully!"));
                      queryClient.invalidateQueries({ queryKey: ["invoices"] });
                    },
                  });
                  message.success(t("Đã lưu tiền mặt. Đang chuyển sang ZaloPay...", "Cash payment recorded. Redirecting to ZaloPay..."));
                  setIsPaymentModalOpen(false);
                  queryClient.invalidateQueries({ queryKey: ["invoices"] });
                } catch (err: any) {
                  message.error(t("Lỗi tạo URL ZaloPay!", "Failed to create ZaloPay URL!"));
                }
              },
              onError: (err: any) => {
                message.error(err?.response?.data?.message || t("Lỗi ghi nhận tiền mặt!", "Failed to record cash payment!"));
              }
            }
          );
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
          confirmPayment(
            { id: selectedInvoice.booking.id, payload },
            {
              onSuccess: () => {
                message.success(t("Xác nhận thanh toán thành công!", "Payment confirmed successfully!"));
                setIsPaymentModalOpen(false);
                setInvoiceIdToPrint(selectedInvoice.id);
                queryClient.invalidateQueries({ queryKey: ["invoices"] });
              },
              onError: (err: any) => {
                message.error(err?.response?.data?.message || t("Lỗi khi xác nhận thanh toán!", "Failed to confirm payment!"));
              }
            }
          );
        }
      });
      return;
    }
    
    confirmPayment(
      { id: selectedInvoice.booking.id, payload },
      {
        onSuccess: () => {
          message.success(t("Thanh toán thành công!", "Payment successful!"));
          setIsPaymentModalOpen(false);
          setInvoiceIdToPrint(selectedInvoice.id);
          queryClient.invalidateQueries({ queryKey: ["invoices"] });
        },
        onError: (err: any) => {
          message.error(err?.response?.data?.message || t("Lỗi khi xác nhận thanh toán!", "Failed to confirm payment!"));
        }
      }
    );
  };

  const columns: ColumnsType<any> = [
    {
      title: t("Mã hóa đơn", "Invoice Code"),
      dataIndex: "invoiceCode",
      render: (val, record) => (
        <span className="font-semibold text-blue-600">
          {val || `#${record.id}`}
        </span>
      ),
    },
    {
      title: t("Mã đặt lịch", "Booking Code"),
      dataIndex: ["booking", "bookingCode"],
      render: (val) => (
        <span className="font-medium text-gray-700">
          {val || "-"}
        </span>
      ),
    },
    {
      title: t("Khách hàng", "Customer"),
      dataIndex: ["booking", "customer"],
      render: (customer) => (
        <div className="flex flex-col">
          <span className="font-medium text-gray-800">{customer?.full_name || customer?.fullName || t("Khách vãng lai", "Walk-in customer")}</span>
          <span className="text-gray-500 text-xs">{customer?.phone || "-"}</span>
        </div>
      ),
    },
    {
      title: t("Ngày tạo", "Created Date"),
      dataIndex: "createdAt",
      render: (val, record: any) => {
        const dateVal = val || record.created_at || record.createdAt;
        return dateVal ? dayjs(dateVal).format("HH:mm - DD/MM/YYYY") : "-";
      }
    },
    {
      title: t("Tổng tiền", "Total Amount"),
      dataIndex: "totalAmount",
      render: (val, record) => {
        const { finalPrice } = calculateBookingDiscountAndTotal(record);
        return (
          <span className="font-semibold text-green-600">{formatVND(finalPrice)}</span>
        );
      },
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: ["booking", "paymentStatus"],
      render: (val) => (
        <Tag color={PAYMENT_STATUS_COLOR[val as keyof typeof PAYMENT_STATUS_COLOR] || "default"}>
          {PAYMENT_STATUS_LABEL[val as keyof typeof PAYMENT_STATUS_LABEL] || val}
        </Tag>
      ),
    },
    {
      title: t("Thao tác", "Actions"),
      key: "action",
      render: (_, record) => (
        <div className="flex gap-2">
            <Button
              type="text"
              icon={<EyeOutlined />}
              title={t("Xem hóa đơn", "View invoice")}
              onClick={() => setInvoiceIdToPrint(record.id)}
              className="text-blue-600 hover:bg-blue-50"
            />
            {record.booking?.paymentStatus !== "PAID" && (
              <Button
                type="text"
                icon={<WalletOutlined />}
                title={t("Thanh toán", "Pay")}
                onClick={() => handleOpenPayment(record)}
                className="text-green-600 hover:bg-green-50"
              />
            )}
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto w-full">
      <div className="card w-100 position-relative overflow-hidden mb-4 border-0 shadow-sm rounded-xl">
        <div className="card-body p-4">
          <Title level={3} className="mb-2 mt-0">{t("Quản lý hóa đơn & Thanh toán", "Invoice & Payment Management")}</Title>
          <Text type="secondary">{t("Danh sách hóa đơn của khách hàng chờ thanh toán hoặc đã thanh toán.", "List of customer invoices awaiting payment or already paid.")}</Text>
        </div>
      </div>

      <Card bordered={false} className="shadow-sm rounded-xl">
        <div className="flex flex-nowrap items-center gap-3 mb-6 overflow-x-auto pb-1 w-full">
          <Input
            placeholder={t("Mã hóa đơn, SĐT...", "Invoice code, Phone...")}
            prefix={<SearchOutlined className="text-gray-400" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ minWidth: 200, height: 40, borderRadius: 8 }}
            allowClear
          />
          <Select
            value={paymentStatus}
            onChange={setPaymentStatus}
            options={[
              { value: "", label: t("Tất cả trạng thái", "All statuses") },
              { value: "UNPAID", label: t("Chưa thanh toán", "Unpaid") },
              { value: "WAITING_DEPOSIT", label: t("Chờ đặt cọc", "Awaiting deposit") },
              { value: "DEPOSITED", label: t("Đã đặt cọc", "Deposited") },
              { value: "PARTIAL", label: t("Thanh toán một phần", "Partially paid") },
              { value: "CUSTOMER_NOT_PAID", label: t("Khách chưa thanh toán / Ghi nợ", "Unpaid / Debt") },
              { value: "PAID", label: t("Đã thanh toán", "Paid") },
            ]}
            style={{ minWidth: 200, height: 40 }}
          />
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as any)}
            style={{ minWidth: 260, height: 40, borderRadius: 8 }}
            format="DD/MM/YYYY"
          />
          <Button 
            className="h-10 rounded-lg px-4 flex items-center justify-center" 
            onClick={() => {
              setSearchText("");
              setPaymentStatus("");
              setDateRange(null);
              setCurrentPage(1);
            }}
          >
            {t("Đặt lại", "Reset")}
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={invoices}
          rowKey="id"
          loading={isLoading}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: totalItems,
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            },
            showTotal: (total) => t(`Tổng ${total} hóa đơn`, `Total ${total} invoices`),
            showSizeChanger: true,
          }}
          className="overflow-x-auto"
        />
      </Card>

      {selectedInvoice && (() => {
        const { originalPrice, finalPrice, paidAmount, depositAmount, previouslyPaid, calcRemainingAmount } = calculateBookingDiscountAndTotal(selectedInvoice);
        return (
          <PaymentConfirmationModal
            isOpen={isPaymentModalOpen}
            onClose={() => !isConfirming && setIsPaymentModalOpen(false)}
            onConfirm={handleConfirmPayment}
            isPending={isConfirming}
            originalPrice={originalPrice}
            finalPrice={finalPrice}
            paidAmount={paidAmount}
            depositAmount={depositAmount}
            previouslyPaid={previouslyPaid}
            calcRemainingAmount={calcRemainingAmount}
            initialVoucherId={selectedInvoice.booking?.voucherId || null}
            initialVoucherCode={selectedInvoice.booking?.voucher?.code || selectedInvoice.booking?.voucherInfo?.code}
            bookingId={selectedInvoice.booking?.id}
            customerId={selectedInvoice.booking?.customerId}
            bookingCode={selectedInvoice.booking?.bookingCode}
          />
        );
      })()}

      {invoiceIdToPrint && (
        <InvoiceDetailModal
          isOpen={!!invoiceIdToPrint}
          onClose={() => setInvoiceIdToPrint(null)}
          invoiceId={invoiceIdToPrint}
        />
      )}
    </div>
  );
}
