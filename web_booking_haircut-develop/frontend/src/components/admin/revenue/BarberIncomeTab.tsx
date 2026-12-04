import { useState } from "react";
import { Table, Modal } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useBarberIncomes, useBarberIncomeDetails } from "../../../hooks/useRevenue";
import { formatVND } from "../../../lib/helper";
import { IBarberIncome, IBarberIncomeDetail } from "../../../types/revenue";
import { useLanguage } from "../../../contexts/LanguageContext";

interface BarberIncomeTabProps {
  startDate?: string;
  endDate?: string;
}

export default function BarberIncomeTab({ startDate, endDate }: BarberIncomeTabProps) {
  const { t } = useLanguage();
  const [selectedBarberId, setSelectedBarberId] = useState<number | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  const { data: incomes = [], isLoading } = useBarberIncomes({ startDate, endDate });
  
  const { data: detailsData, isLoading: isLoadingDetails } = useBarberIncomeDetails(
    selectedBarberId as number,
    { startDate, endDate, page: pagination.page, limit: pagination.limit }
  );

  const columns: ColumnsType<IBarberIncome> = [
    {
      title: t("Tên thợ", "Barber Name"),
      dataIndex: "barberName",
      key: "barberName",
      render: (text) => <span className="font-semibold text-blue-600">{text}</span>,
    },
    {
      title: t("Số dịch vụ hoàn thành", "Completed Services"),
      dataIndex: "completedServicesCount",
      key: "completedServicesCount",
    },
    {
      title: t("Tổng doanh thu mang lại", "Total Revenue Generated"),
      dataIndex: "totalRevenue",
      key: "totalRevenue",
      render: (val) => formatVND(val),
    },
    {
      title: t("Tổng thu nhập hoa hồng", "Total Commission"),
      dataIndex: "totalCommission",
      key: "totalCommission",
      render: (val) => <strong>{formatVND(val)}</strong>,
    },
  ];

  const detailColumns: ColumnsType<IBarberIncomeDetail> = [
    {
      title: t("Mã Booking", "Booking Code"),
      dataIndex: "bookingCode",
      key: "bookingCode",
    },
    {
      title: t("Tên dịch vụ", "Service Name"),
      dataIndex: "serviceName",
      key: "serviceName",
      render: (val) => (
        <div className="flex flex-col gap-1">
          {(Array.isArray(val) ? val : [val]).map((v, i) => (
            <div key={i}>{v}</div>
          ))}
        </div>
      ),
    },
    {
      title: t("Ngày hoàn thành", "Completed Date"),
      dataIndex: "completedAt",
      key: "completedAt",
      render: (date) => date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "N/A",
    },
    {
      title: t("Giá dịch vụ", "Service Price"),
      dataIndex: "servicePrice",
      key: "servicePrice",
      render: (val) => (
        <div className="flex flex-col gap-1">
          {(Array.isArray(val) ? val : [val]).map((v, i) => (
            <div key={i}>{formatVND(v)}</div>
          ))}
        </div>
      ),
    },
    {
      title: t("Tỉ lệ hoa hồng", "Commission Rate"),
      dataIndex: "commissionRate",
      key: "commissionRate",
      render: (val) => (
        <div className="flex flex-col gap-1">
          {(Array.isArray(val) ? val : [val]).map((v, i) => (
            <div key={i}>{v}%</div>
          ))}
        </div>
      ),
    },
    {
      title: t("Tiền nhận được", "Commission Earned"),
      dataIndex: "commissionAmount",
      key: "commissionAmount",
      render: (val) => (
        <div className="flex flex-col gap-1">
          {(Array.isArray(val) ? val : [val]).map((v, i) => (
            <strong key={i}>{formatVND(v)}</strong>
          ))}
        </div>
      ),
    },
  ];

  const selectedBarberName = incomes.find(i => i.barberId === selectedBarberId)?.barberName;

  return (
    <div className="card mt-4 mb-4">
      <div className="card-body">
        <h5 className="card-title fw-semibold mb-4">{t("Thu nhập thợ (Hoa hồng dịch vụ)", "Barber Income (Service Commission)")}</h5>
        <Table
          rowKey="barberId"
          columns={columns}
          dataSource={incomes}
          loading={isLoading}
          pagination={{ pageSize: 10 }}
          onRow={(record) => ({
            onClick: () => {
              setSelectedBarberId(record.barberId);
              setPagination({ page: 1, limit: 10 });
            },
            style: { cursor: 'pointer' }
          })}
        />

        <Modal
          title={`${t("Chi tiết thu nhập", "Income Details")} - ${selectedBarberName || ''}`}
          open={!!selectedBarberId}
          onCancel={() => setSelectedBarberId(null)}
          footer={null}
          width={800}
        >
          <Table
            rowKey="id"
            columns={detailColumns}
            dataSource={detailsData?.details || []}
            loading={isLoadingDetails}
            pagination={{
              current: detailsData?.currentPage || 1,
              pageSize: pagination.limit,
              total: detailsData?.totalItems || 0,
              onChange: (page, pageSize) => setPagination({ page, limit: pageSize })
            }}
          />
          <div className="text-red-500 mt-2" style={{ fontSize: '13px', fontStyle: 'italic', color: '#64748b' }}>
            {t('* Lưu ý: Đối với các dịch vụ "Combo cắt gội", hoa hồng của thợ sẽ được tính mặc định dựa trên giá dịch vụ cắt tóc nam chuẩn (120.000 ₫). Các dịch vụ liên quan đến nhân viên gội sẽ được loại bỏ khỏi danh sách.', '* Note: For "Haircut & Wash Combo" services, barber commission is calculated by default based on the standard men\'s haircut price (120,000 ₫). Services performed by shampoo staff are excluded from this list.')}
          </div>
        </Modal>
      </div>
    </div>
  );
}
