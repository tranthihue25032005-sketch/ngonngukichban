import { useState, useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { Table, Tag, DatePicker, Select, Space, Tabs, Row, Col, Statistic, Dropdown, Progress } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useDashboardMetrics, useRevenues } from "../../../hooks/useRevenue";
import { formatVND } from "../../../lib/helper";
import { PAYMENT_STATUS_COLOR, PAYMENT_STATUS_LABEL } from "../../../lib/constants";
import type { PaymentStatus } from "../../../types/booking";
import BarberIncomeTab from "../../../components/admin/revenue/BarberIncomeTab";
import { useLanguage, tl } from "../../../contexts/LanguageContext";

const { RangePicker } = DatePicker;

const formatTr = (v: number) => `${(v / 1000000).toFixed(1)}${tl("tr", "M")}`;

export default function RevenuePage() {
  const { t } = useLanguage();
  const [datePreset, setDatePreset] = useState<string>("this_month");
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string | undefined>();
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  const queryParams = useMemo(() => {
    let startDate: string | undefined = undefined;
    let endDate: string | undefined = undefined;

    if (datePreset === "today") {
      startDate = dayjs().format("YYYY-MM-DD");
      endDate = dayjs().format("YYYY-MM-DD");
    } else if (datePreset === "7_days") {
      startDate = dayjs().subtract(7, "day").format("YYYY-MM-DD");
      endDate = dayjs().format("YYYY-MM-DD");
    } else if (datePreset === "30_days") {
      startDate = dayjs().subtract(30, "day").format("YYYY-MM-DD");
      endDate = dayjs().format("YYYY-MM-DD");
    } else if (datePreset === "this_month") {
      startDate = dayjs().startOf("month").format("YYYY-MM-DD");
      endDate = dayjs().endOf("month").format("YYYY-MM-DD");
    } else if (datePreset === "all") {
      startDate = undefined;
      endDate = undefined;
    } else if (datePreset === "custom" && dateRange) {
      startDate = dateRange[0]?.format("YYYY-MM-DD");
      endDate = dateRange[1]?.format("YYYY-MM-DD");
    }

    return {
      page: pagination.page,
      limit: pagination.limit,
      paymentMethod,
      startDate,
      endDate,
    };
  }, [pagination, paymentMethod, datePreset, dateRange]);

  const { data: metrics } = useDashboardMetrics({ startDate: queryParams.startDate, endDate: queryParams.endDate });
  const { data: revenuesData, isLoading } = useRevenues(queryParams);

  // 1. Line/Area Chart: Doanh thu theo thời gian
  const timeSeries = useMemo(
    () => [
      {
        name: t("Tổng doanh thu", "Total revenue"),
        data: metrics?.revenue.trend.map((r) => r.revenue) || [],
      },
    ],
    [metrics, t]
  );
  
  const timeOptions: ApexOptions = useMemo(
    () => ({
      chart: { type: "area", fontFamily: "'Plus Jakarta Sans', sans-serif", height: 350, toolbar: { show: false } },
      stroke: { curve: "smooth", width: 2 },
      fill: { type: "gradient", gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0, stops: [0, 90, 100] } },
      colors: ["#5D87FF"],
      dataLabels: { enabled: false },
      xaxis: {
        categories: metrics?.revenue.trend.map((r) => {
          const parts = r.date.split("-");
          return parts.length >= 2 ? t(`T${parts[1]}/${parts[0]}`, `${parts[1]}/${parts[0]}`) : r.date;
        }) || [],
      },
      yaxis: { labels: { formatter: (val) => formatTr(val) } },
      tooltip: { y: { formatter: (val: number) => formatVND(val) } },
    }),
    [metrics, t]
  );

  // 2. Bar Chart: Doanh thu theo dịch vụ
  const serviceSeries = useMemo(
    () => [
      {
        name: t("Doanh thu", "Revenue"),
        data: metrics?.revenueByService.map(s => s.revenue) || []
      }
    ],
    [metrics, t]
  );

  const serviceOptions: ApexOptions = useMemo(
    () => ({
      chart: { type: 'bar', height: 320, toolbar: { show: false }, fontFamily: "'Plus Jakarta Sans', sans-serif" },
      plotOptions: { bar: { horizontal: true, borderRadius: 4, distributed: true } },
      colors: ['#5D87FF', '#49BEFF', '#13DEB9', '#FFAE1F', '#FA896B'],
      dataLabels: { enabled: false },
      xaxis: { categories: metrics?.revenueByService.map(s => s.name) || [], labels: { formatter: (val) => formatTr(Number(val)) } },
      tooltip: { y: { formatter: (val: number) => formatVND(val) } },
      legend: { show: false }
    }),
    [metrics, t]
  );

  // 3. Donut Chart: Doanh thu theo phương thức thanh toán
  const paymentSeries = useMemo(
    () => metrics?.revenueByPaymentMethod.map(p => p.revenue) || [],
    [metrics]
  );

  const paymentLabels = useMemo(() => {
    const paymentLabelMap: Record<string, string> = {
      VNPAY: "VNPay",
      CASH: t("Tiền mặt", "Cash"),
      ZALOPAY: "ZaloPay",
      BANK_TRANSFER: t("Chuyển khoản", "Bank transfer"),
      WALLET: t("Ví hệ thống", "System wallet")
    };
    return metrics?.revenueByPaymentMethod.map(p => paymentLabelMap[p.method] || p.method) || [];
  }, [metrics, t]);
  
  const paymentOptions: ApexOptions = {
    chart: { type: "donut", fontFamily: "'Plus Jakarta Sans', sans-serif" },
    labels: paymentLabels,
    legend: { position: "bottom" },
    dataLabels: { 
      enabled: true, 
      formatter: (val: number, opts: any) => {
        const amount = opts.w.globals.seriesTotals[opts.seriesIndex];
        return `${val.toFixed(0)}% - ${formatTr(amount)}`;
      },
      style: { fontSize: "10px" }
    },
    tooltip: { y: { formatter: (val: number) => formatVND(val) } },
    colors: ["#13DEB9", "#5D87FF", "#FFAE1F", "#FA896B", "#49BEFF"],
  };

  // 4. Voucher Usage Rate
  const voucherUsageRate = Math.min(100, Math.round(((metrics?.voucherStats?.usageCount || 0) / (metrics?.bookingStats?.completed || 1)) * 100));

  const columns: ColumnsType<any> = [
    {
      title: t("Mã hóa đơn", "Invoice code"),
      dataIndex: "invoiceCode",
      key: "invoiceCode",
      render: (text) => <span className="font-semibold text-blue-600">{text}</span>,
    },
    {
      title: t("Khách hàng", "Customer"),
      key: "customer",
      render: (_, record) => record.booking?.customer?.fullName || t("Khách vãng lai", "Walk-in customer"),
    },
    {
      title: t("Phương thức TT", "Payment method"),
      key: "paymentMethod",
      render: (_, record) => record.booking?.payments?.map((p: any) => p.paymentMethod).join(", ") || "—",
    },
    {
      title: t("Trạng thái", "Status"),
      key: "paymentStatus",
      render: (_, record) => {
        const status = record.booking?.payments?.[0]?.paymentStatus || "UNPAID";
        return (
          <Tag color={PAYMENT_STATUS_COLOR[status as PaymentStatus]}>
            {PAYMENT_STATUS_LABEL[status as PaymentStatus] || status}
          </Tag>
        );
      },
    },
    {
      title: t("Ngày tạo", "Created at"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => dayjs(date).format("DD/MM/YYYY HH:mm"),
    },
    {
      title: t("Tổng tiền", "Total amount"),
      dataIndex: "totalAmount",
      key: "totalAmount",
      render: (v) => <strong className="text-primary">{formatVND(v)}</strong>,
    },
  ];

  const getFilterLabel = () => {
    switch (datePreset) {
      case "today": return t("Hôm nay", "Today");
      case "7_days": return t("7 ngày qua", "Last 7 days");
      case "30_days": return t("30 ngày qua", "Last 30 days");
      case "this_month": return t("Tháng này", "This month");
      case "all": return t("Tất cả thời gian", "All time");
      case "custom": return t("Khoảng thời gian", "Custom range");
      default: return t("Bộ lọc", "Filter");
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center my-3">
        <div>
          <h1 className="fw-semibold mb-1">{t("Quản lý doanh thu", "Revenue Management")}</h1>
          <p className="text-muted mb-0">{t("Theo dõi, phân tích và quản lý dòng tiền", "Track, analyze, and manage cash flow")}</p>
        </div>
        <Space>
          {datePreset === "custom" && (
            <RangePicker 
              format="DD/MM/YYYY" 
              onChange={(dates) => {
                setDateRange(dates as any);
                setPagination(p => ({ ...p, page: 1 }));
              }}
              allowClear={false}
            />
          )}
          <Dropdown 
            menu={{
              items: [
                { key: "today", label: t("Hôm nay", "Today") },
                { key: "7_days", label: t("7 ngày qua", "Last 7 days") },
                { key: "30_days", label: t("30 ngày qua", "Last 30 days") },
                { key: "this_month", label: t("Tháng này", "This month") },
                { key: "all", label: t("Tất cả thời gian", "All time") },
                { key: "custom", label: t("Khoảng thời gian", "Custom range") },
              ],
              onClick: (e) => { 
                setDatePreset(e.key); 
                setPagination(p => ({ ...p, page: 1 }));
              }
            }} 
            trigger={['click']} 
            placement="bottomRight"
          >
            <button
              className="btn btn-outline-primary d-flex align-items-center gap-2"
              type="button"
            >
              <i className="ti ti-calendar"></i>
              <span>{getFilterLabel()}</span>
              <i className="ti ti-chevron-down ms-1"></i>
            </button>
          </Dropdown>
        </Space>
      </div>

      <div className="row mb-4">
        {[
          { label: t("Tổng doanh thu", "Total revenue"), value: metrics?.revenue.total || 0, color: "#5D87FF" },
          { label: t("Doanh thu hôm nay", "Today's revenue"), value: metrics?.todayRevenue || 0, color: "#13DEB9" },
          { label: t("Doanh thu tháng này", "This month's revenue"), value: metrics?.monthRevenue || 0, color: "#49BEFF" },
          { label: t("Tổng tiền hoàn", "Total refunds"), value: metrics?.totalRefund || 0, color: "#FFAE1F" },
          { label: t("Thu nhập Barber", "Barber earnings"), value: metrics?.totalCommission || 0, color: "#FA896B" },
        ].map((card) => (
          <div key={card.label} className="col-sm-6 col-lg-2" style={{ flex: '1 0 20%' }}>
            <div className="card h-100">
              <div className="card-body p-3">
                <p className="text-muted mb-1 fs-3">{card.label}</p>
                <h3 className="fw-bolder mb-0" style={{ fontSize: "1.4rem", color: card.color }}>
                  {formatVND(Number(card.value))}
                </h3>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row mb-4">
        <div className="col-lg-8 d-flex align-items-stretch">
          <div className="card w-100 h-100">
            <div className="card-body">
              <h5 className="card-title fw-semibold mb-3">{t("Doanh thu theo thời gian", "Revenue Over Time")}</h5>
              <Chart options={timeOptions} series={timeSeries} type="area" height={350} />
            </div>
          </div>
        </div>
        <div className="col-lg-4 d-flex align-items-stretch">
          <div className="card w-100 h-100">
            <div className="card-body">
              <h5 className="card-title fw-semibold mb-3">{t("Phương thức thanh toán", "Payment Methods")}</h5>
              <Chart options={paymentOptions} series={paymentSeries} type="donut" height={350} />
            </div>
          </div>
        </div>
      </div>

      <div className="row mb-4">
        <div className="col-lg-8 d-flex align-items-stretch">
          <div className="card w-100 h-100">
            <div className="card-body">
              <h5 className="card-title fw-semibold mb-3">{t("Top 5 Dịch vụ (Doanh thu)", "Top 5 Services (Revenue)")}</h5>
              <Chart options={serviceOptions} series={serviceSeries} type="bar" height={320} />
            </div>
          </div>
        </div>
        <div className="col-lg-4 d-flex align-items-stretch">
          <div className="card w-100">
            <div className="card-body d-flex flex-column justify-content-between">
              <h5 className="card-title fw-semibold mb-0">{t("Thống kê Voucher", "Voucher Statistics")}</h5>

              {/* Tỷ lệ sử dụng */}
              <div className="d-flex align-items-center gap-3">
                <Progress
                  type="circle"
                  percent={voucherUsageRate}
                  size={72}
                  strokeColor="#5D87FF"
                  strokeWidth={6}
                  format={(p) => <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#5D87FF' }}>{p}%</span>}
                />
                <div>
                  <h6 className="fw-semibold mb-1" style={{ color: '#5D87FF', fontSize: '0.95rem' }}>{t("Tỷ lệ sử dụng voucher", "Voucher usage rate")}</h6>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>{t("trên tổng booking hoàn thành", "of total completed bookings")}</span>
                </div>
              </div>

              <hr className="my-0" style={{ opacity: 0.12 }} />

              {/* KPI */}
              <div className="d-flex align-items-center gap-3">
                <div className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 44, height: 44, backgroundColor: 'rgba(93,135,255,0.1)' }}>
                  <i className="ti ti-discount-2 fs-4" style={{ color: '#5D87FF' }}></i>
                </div>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.85rem' }}>{t("Tổng tiền giảm giá", "Total discount")}</span>
                  <h5 className="fw-bold mb-0" style={{ color: '#5D87FF', fontSize: '1.15rem' }}>{formatVND(Number(metrics?.voucherStats?.totalDiscount || 0))}</h5>
                </div>
              </div>

              <div className="d-flex align-items-center gap-3">
                <div className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 44, height: 44, backgroundColor: 'rgba(19,222,185,0.1)' }}>
                  <i className="ti ti-ticket fs-4" style={{ color: '#13DEB9' }}></i>
                </div>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.85rem' }}>{t("Số lượt áp dụng", "Times applied")}</span>
                  <h5 className="fw-bold mb-0" style={{ color: '#13DEB9', fontSize: '1.15rem' }}>{metrics?.voucherStats?.usageCount || 0} {t("lượt", "uses")}</h5>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <Tabs defaultActiveKey="1" items={[
            {
              key: '1',
              label: t('Thu nhập thợ (Hoa hồng)', 'Barber Income (Commission)'),
              children: (
                <BarberIncomeTab 
                  startDate={queryParams.startDate} 
                  endDate={queryParams.endDate} 
                />
              )
            },
            {
              key: '2',
              label: t('Lịch sử giao dịch gần đây', 'Recent Transaction History'),
              children: (
                <>
                  <div className="mb-3 d-flex justify-content-end">
                    <Select
                      placeholder={t("Lọc phương thức thanh toán", "Filter payment method")}
                      allowClear
                      style={{ width: 220 }}
                      value={paymentMethod}
                      onChange={(val) => {
                        setPaymentMethod(val);
                        setPagination(p => ({ ...p, page: 1 }));
                      }}
                    >
                      <Select.Option value="CASH">{t("Tiền mặt", "Cash")}</Select.Option>
                      <Select.Option value="VNPAY">VNPay</Select.Option>
                    </Select>
                  </div>
                  <Table
                    rowKey="id"
                    columns={columns}
                    dataSource={revenuesData?.revenues || []}
                    loading={isLoading}
                    pagination={{ 
                      current: revenuesData?.currentPage || 1,
                      pageSize: pagination.limit,
                      total: revenuesData?.totalItems || 0,
                      onChange: (page, pageSize) => setPagination({ page, limit: pageSize })
                    }}
                  />
                </>
              )
            }
          ]} />
        </div>
      </div>
    </>
  );
}