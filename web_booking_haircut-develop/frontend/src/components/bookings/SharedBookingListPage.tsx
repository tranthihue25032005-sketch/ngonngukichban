import { useState, useMemo } from "react";
import { Table, Tag, Input, Select, Button, Avatar, DatePicker, message, Tooltip, } from "antd";
import { SearchOutlined, ReloadOutlined, PlusOutlined,} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useBookingsPaged, useBookingMetrics } from "../../hooks/useBookings";
import { type BookingStatus, type PaymentStatus, type IBookingWithRelations,} from "../../types/booking";
import {
  BOOKING_STATUS_COLOR,
  BOOKING_STATUS_LABEL,
  PAYMENT_STATUS_COLOR,
  PAYMENT_STATUS_LABEL,
} from "../../lib/constants";

import CreateBookingModal from "../../components/receptionist/CreateBookingModal";
import { useLanguage } from "../../contexts/LanguageContext";

const { RangePicker } = DatePicker;

export default function SharedBookingListPage({ basePath }: { basePath: string }) {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const statusOptions = useMemo(
    () =>
      (Object.keys(BOOKING_STATUS_LABEL) as BookingStatus[]).map((s) => ({
        value: s,
        label: BOOKING_STATUS_LABEL[s],
      })),
    [lang]
  );

  const paymentOptions = useMemo(
    () =>
      (Object.keys(PAYMENT_STATUS_LABEL) as PaymentStatus[]).map((s) => ({
        value: s,
        label: PAYMENT_STATUS_LABEL[s],
      })),
    [lang]
  );

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | string | undefined>();
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | undefined>();
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const queryParams = useMemo(() => {
    return {
      page: pagination.page,
      limit: pagination.limit,
      search: searchText || undefined,
      status: statusFilter || undefined,
      paymentStatus: paymentFilter || undefined,
      dateFrom: dateRange?.[0] ? dateRange[0].format("YYYY-MM-DD") : undefined,
      dateTo: dateRange?.[1] ? dateRange[1].format("YYYY-MM-DD") : undefined,
    };
  }, [pagination, searchText, statusFilter, paymentFilter, dateRange]);

  const { data: bookingsData, isLoading } = useBookingsPaged(queryParams);
  const { data: bookingMetrics } = useBookingMetrics();

  const bookings = bookingsData?.data || [];
  const meta = bookingsData?.meta || { totalItems: 0, currentPage: 1, totalPages: 1, itemsPerPage: 10 };

  const handleSearchChange = (val: string) => {
    setSearchText(val);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleStatusFilterChange = (val: BookingStatus | string | undefined) => {
    setStatusFilter(val);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handlePaymentFilterChange = (val: PaymentStatus | undefined) => {
    setPaymentFilter(val);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleDateRangeChange = (dates: any) => {
    setDateRange(dates);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleResetFilters = () => {
    setSearchText("");
    setStatusFilter(undefined);
    setPaymentFilter(undefined);
    setDateRange(null);
    setPagination({ page: 1, limit: 10 });
  };

  const urgentBookings = useMemo(() => {
    return bookings.filter(b => {
      if (b.status !== "PENDING_CONFIRMATION") return false;
      if (!b.bookingDate) return false;
      const apptTime = b.startTime || "00:00";
      const apptDateTime = dayjs(`${b.bookingDate}T${apptTime}`);
      const diffHours = apptDateTime.diff(dayjs(), "hour", true);
      return diffHours > 0 && diffHours < 12;
    });
  }, [bookings]);

  const columns: ColumnsType<IBookingWithRelations> = [
    {
      title: t("Mã Booking", "Booking Code"),
      dataIndex: "bookingCode",
      render: (_, record) => {
        return (
          <span className="font-semibold text-blue-600">
            {record.bookingCode || `#${record.id}`}
          </span>
        );
      },
    },
    {
      title: t("Họ tên", "Full Name"),
      key: "customer",
      render: (_, record) => {
        return (
          <div className="flex flex-col">
            <span className="text-gray-800 font-medium">
              {record.customerName}
            </span>
            <span className="text-gray-500 text-xs">{record.customerPhone}</span>
          </div>
        );
      },
    },
    {
      title: t("Thợ cắt", "Barber"),
      key: "barber",
      render: (_, record) => {
        const barberAny = record.barber as any;
        const name = record.barberName || record.barber?.employee?.user?.fullName || barberAny?.fullName || t("Thợ cắt", "Barber");
        const avatar = record.barber?.employee?.user?.avatarUrl || barberAny?.avatarUrl;
        return (
          <div className="flex items-center gap-2">
            <Avatar size="small" src={avatar} className="bg-gray-200 text-gray-600">
              {name?.[0]}
            </Avatar>
            <span className="font-medium text-gray-700">{name}</span>
          </div>
        );
      },
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      key: "status",
      width: 140,
      render: (status, record) => {
        const isExpired = 
            (status === "WAITING_PAYMENT" || status === "PENDING_CONFIRMATION") && 
            record.paymentStatus === "UNPAID" && 
            record.depositAmount > 0 &&
            dayjs().diff(dayjs(record.createdAt), 'minute') >= 15;
        if (isExpired) {
            return (
                <Tooltip title={t("Đã quá 15 phút không thanh toán cọc", "Deposit unpaid for over 15 minutes")}>
                    <Tag color="error">{t("Đã hủy (Quá hạn)", "Cancelled (Expired)")}</Tag>
                </Tooltip>
            );
        }
        return (
          <Tag color={BOOKING_STATUS_COLOR[status as BookingStatus]}>
            {BOOKING_STATUS_LABEL[status as BookingStatus]}
          </Tag>
        );
      },
    },
    {
      title: t("Thời gian", "Time"),
      dataIndex: "bookingDate",
      render: (_, record) => (
        <div className="flex flex-col">
          <span className="font-medium text-[#FA896B]">
            {record.startTime?.slice(0, 5)}
          </span>
          <span className="text-gray-500 text-sm">
            {record.bookingDate ? dayjs(record.bookingDate).format("DD/MM/YYYY") : "�"}
          </span>
        </div>
      ),
      sorter: (a, b) =>
        dayjs(a.bookingDate).valueOf() - dayjs(b.bookingDate).valueOf(),
    },
    {
      title: t("Thanh toán", "Payment"),
      dataIndex: "paymentStatus",
      key: "paymentStatus",
      render: (paymentStatus) => (
        <Tag color={PAYMENT_STATUS_COLOR[paymentStatus] || "default"}>
          {PAYMENT_STATUS_LABEL[paymentStatus] || paymentStatus || t("Chưa thanh toán", "Unpaid")}
        </Tag>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-6 pt-4">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="font-semibold text-xl text-gray-800 mb-1">{t("Quản lý lịch hẹn", "Booking Management")}</h1>
            <p className="text-gray-500 text-sm">{t("Quản lý, xác nhận, check-in và dời lịch", "Manage, confirm, check in, and reschedule appointments")}</p>
          </div>
          <Button 
            type="primary" 
            style={{ backgroundColor: '#5D87FF', border: 'none' }}
            icon={<PlusOutlined />}
            size="large"
            onClick={() => setIsCreateModalOpen(true)}
          >
            {t("Tạo lịch hẹn mới", "New Booking")}
          </Button>
        </div>

        {/* Urgent Alert */}
        {urgentBookings.length > 0 && (
          <div className="bg-red-50 border border-red-300 p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-sm animate-pulse">
            <div className="flex items-center gap-2">
              <span className="text-red-600 font-bold text-lg">{t("Thông báo:", "Notice:")}</span>
              <span className="text-red-800 font-medium">
                {t("Có", "There are")} <strong className="text-red-600 text-lg">{urgentBookings.length}</strong> {t("đơn đặt lịch sát giờ (< 12 tiếng) đang chờ duyệt! Vui lòng xử lý ngay để tránh nhỡ lịch khách hàng.", "upcoming bookings (< 12 hours) pending confirmation! Please handle them promptly to avoid missing customer appointments.")}
              </span>
            </div>
            <Button
              type="primary"
              danger
              size="small"
              onClick={() => {
                handleStatusFilterChange("PENDING_CONFIRMATION");
                message.info(t("Đã lọc danh sách các lịch hẹn chờ duyệt!", "Filtered to pending confirmation bookings!"));
              }}
            >
              {t("Xem ngay", "View now")} ({urgentBookings.length})
            </Button>
          </div>
        )}

        {/* KPI Summary Cards from useBookingMetrics */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <div 
            onClick={() => handleStatusFilterChange(statusFilter === "PENDING_CONFIRMATION" ? undefined : "PENDING_CONFIRMATION")}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${statusFilter === "PENDING_CONFIRMATION" ? "bg-amber-50 border-amber-400 shadow-sm" : "bg-white border-gray-200 hover:border-amber-300"}`}
          >
            <div className="text-xs text-gray-500 font-medium">{t("Chờ xác nhận", "Pending confirmation")}</div>
            <div className="text-xl font-bold text-amber-600 mt-1">
              {bookingMetrics?.metrics?.PENDING_CONFIRMATION || 0}
            </div>
          </div>
          <div 
            onClick={() => handleStatusFilterChange(statusFilter === "CONFIRMED" ? undefined : "CONFIRMED")}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${statusFilter === "CONFIRMED" ? "bg-blue-50 border-blue-400 shadow-sm" : "bg-white border-gray-200 hover:border-blue-300"}`}
          >
            <div className="text-xs text-gray-500 font-medium">{t("Đã xác nhận", "Confirmed")}</div>
            <div className="text-xl font-bold text-blue-600 mt-1">
              {bookingMetrics?.metrics?.CONFIRMED || 0}
            </div>
          </div>
          <div 
            onClick={() => handleStatusFilterChange(statusFilter === "CHECKED_IN" ? undefined : "CHECKED_IN")}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${statusFilter === "CHECKED_IN" ? "bg-cyan-50 border-cyan-400 shadow-sm" : "bg-white border-gray-200 hover:border-cyan-300"}`}
          >
            <div className="text-xs text-gray-500 font-medium">{t("Đã check-in", "Checked in")}</div>
            <div className="text-xl font-bold text-cyan-600 mt-1">
              {bookingMetrics?.metrics?.CHECKED_IN || 0}
            </div>
          </div>
          <div 
            onClick={() => handleStatusFilterChange(statusFilter === "IN_PROGRESS" ? undefined : "IN_PROGRESS")}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${statusFilter === "IN_PROGRESS" ? "bg-purple-50 border-purple-400 shadow-sm" : "bg-white border-gray-200 hover:border-purple-300"}`}
          >
            <div className="text-xs text-gray-500 font-medium">{t("Đang phục vụ", "In progress")}</div>
            <div className="text-xl font-bold text-purple-600 mt-1">
              {bookingMetrics?.metrics?.IN_PROGRESS || 0}
            </div>
          </div>
          <div 
            onClick={() => handleStatusFilterChange(statusFilter === "COMPLETED" ? undefined : "COMPLETED")}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${statusFilter === "COMPLETED" ? "bg-green-50 border-green-400 shadow-sm" : "bg-white border-gray-200 hover:border-green-300"}`}
          >
            <div className="text-xs text-gray-500 font-medium">{t("Hoàn thành", "Completed")}</div>
            <div className="text-xl font-bold text-green-600 mt-1">
              {bookingMetrics?.metrics?.COMPLETED || 0}
            </div>
          </div>
          <div 
            onClick={() => handleStatusFilterChange(statusFilter === "CANCELLED" ? undefined : "CANCELLED")}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${statusFilter === "CANCELLED" ? "bg-red-50 border-red-400 shadow-sm" : "bg-white border-gray-200 hover:border-red-300"}`}
          >
            <div className="text-xs text-gray-500 font-medium">{t("Đã hủy", "Cancelled")}</div> 
            <div className="text-xl font-bold text-red-600 mt-1">
              {bookingMetrics?.metrics?.CANCELLED || 0}
            </div>
          </div>
        </div>

        {/* Filter and Table Combined Section */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
          <div className="flex flex-col md:flex-row items-center gap-3 w-full mb-4 pb-4 border-b border-gray-100">
            <Input
              placeholder={t("Mã Booking, Tên, SĐT...", "Booking code, Name, Phone...")}
              prefix={<SearchOutlined className="text-gray-400 mr-1" />}
              value={searchText}
              onChange={(e) => handleSearchChange(e.target.value)}
              allowClear
              style={{ height: 38 }}
              className="w-full md:w-64 rounded-md"
            />
            
            <RangePicker 
              style={{ width: 240, height: 38 }}
              className="rounded-md" 
              format="DD/MM/YYYY"
              value={dateRange}
              onChange={(dates) => handleDateRangeChange(dates as any)}
            />

            <Select
              placeholder={t("Trạng thái", "Status")}
              allowClear
              options={statusOptions}
              value={statusFilter}
              onChange={handleStatusFilterChange}
              style={{ width: 160, height: 38 }}
            />

            <Select
              placeholder={t("Thanh toán", "Payment")}
              allowClear
              options={paymentOptions}
              value={paymentFilter}
              onChange={handlePaymentFilterChange}
              style={{ width: 160, height: 38 }}
            />

            <Button 
              icon={<ReloadOutlined />} 
              onClick={handleResetFilters}
              style={{ height: 38 }}
              className="rounded-md px-4 flex items-center justify-center font-medium"
            >
              {t("Đặt lại", "Reset")}
            </Button>
          </div>

          <Table
            rowKey="id"
            columns={columns}
            dataSource={bookings}
            loading={isLoading}
            onRow={(record) => ({
              onClick: () => navigate(`${basePath}/bookings/${record.id}`),
              className: "cursor-pointer hover:bg-gray-50 transition-colors",
            })}
            locale={{ emptyText: t("Không tìm thấy lịch hẹn", "No bookings found") }}
            pagination={{ 
              current: meta.currentPage,
              total: meta.totalItems,
              pageSize: meta.itemsPerPage, 
              showSizeChanger: true, 
              showTotal: (total) => t(`Tổng ${total} lịch hẹn`, `Total ${total} bookings`),
              onChange: (page, pageSize) => {
                setPagination({ page, limit: pageSize });
              },
            }}
            scroll={{ x: 1000 }}
          />
        </div>
      </div>

      {/* Modals for Create */}
      <CreateBookingModal 
        open={isCreateModalOpen} 
        onCancel={() => setIsCreateModalOpen(false)} 
      />
    </>
  );
}
