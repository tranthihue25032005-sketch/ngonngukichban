import React, { useState, useEffect } from "react";
import { Modal, Table, Tag } from "antd";
import { formatVnd } from "../../../lib/helper";
import dayjs from "dayjs";
import { walletService } from "../../../services/wallet.service";
import { useLanguage } from "../../../contexts/LanguageContext";

interface WalletTransactionsModalProps {
  visible: boolean;
  onClose: () => void;
  walletId: number | null;
  customerName: string;
}

const WalletTransactionsModal: React.FC<WalletTransactionsModalProps> = ({ visible, onClose, walletId, customerName }) => {
  const { t } = useLanguage();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchTransactions = async (page: number) => {
    if (!walletId) return;
    setLoading(true);
    try {
      const res = await walletService.getAllTransactions({ page, limit: 10, walletId });
      if (res.success) {
        setData(res.data);
        setTotal(res.total);
      }
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible && walletId) {
      setPage(1);
      fetchTransactions(1);
    } else {
      setData([]);
    }
  }, [visible, walletId]);

  const columns = [
    {
      title: t("Thời gian", "Time"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (val: string) => dayjs(val).format("DD/MM/YYYY HH:mm")
    },
    {
      title: t("Loại giao dịch", "Transaction type"),
      dataIndex: "type",
      key: "type",
      render: (type: string) => {
        switch (type) {
          case "TOPUP": return <Tag color="blue">{t("Nạp tiền", "Top-up")}</Tag>;
          case "WITHDRAWAL": return <Tag color="orange">{t("Rút tiền", "Withdrawal")}</Tag>;
          case "PAYMENT": return <Tag color="purple">{t("Thanh toán", "Payment")}</Tag>;
          case "REFUND": return <Tag color="green">{t("Hoàn tiền", "Refund")}</Tag>;
          default: return <Tag>{type}</Tag>;
        }
      }
    },
    {
      title: t("Số tiền", "Amount"),
      dataIndex: "amount",
      key: "amount",
      render: (val: number, record: any) => {
        const isDeduction = record.type === "PAYMENT" || record.type === "WITHDRAWAL";
        return (
          <span style={{ color: isDeduction ? "red" : "green", fontWeight: "bold" }}>
            {isDeduction ? "-" : "+"}{formatVnd(Number(val))}
          </span>
        );
      }
    },
    {
      title: t("Mô tả", "Description"),
      dataIndex: "description",
      key: "description"
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => {
        switch (status) {
          case "COMPLETED": return <Tag color="green">{t("Thành công", "Completed")}</Tag>;
          case "PENDING": return <Tag color="warning">{t("Đang chờ", "Pending")}</Tag>;
          case "REJECTED": return <Tag color="red">{t("Bị từ chối", "Rejected")}</Tag>;
          default: return <Tag>{status}</Tag>;
        }
      }
    }
  ];

  return (
    <Modal
      title={t(`Lịch sử giao dịch: ${customerName}`, `Transaction history: ${customerName}`)}
      open={visible}
      onCancel={onClose}
      footer={null}
      width={900}
    >
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page,
          total: total,
          pageSize: 10,
          onChange: (p) => {
            setPage(p);
            fetchTransactions(p);
          }
        }}
      />
    </Modal>
  );
};

export default WalletTransactionsModal;
