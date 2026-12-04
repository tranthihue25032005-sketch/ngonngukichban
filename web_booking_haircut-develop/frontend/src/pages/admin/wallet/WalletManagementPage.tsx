import React, { useState } from "react";
import { Tabs, Table, Input, Button, Card, Space, Tag } from "antd";
import { SearchOutlined, EyeOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { walletService } from "../../../services/wallet.service";
import WithdrawalListPage from "./WithdrawalListPage";
import WalletTransactionsModal from "./WalletTransactionsModal";
import { formatVnd } from "../../../lib/helper";
import { useLanguage } from "../../../contexts/LanguageContext";

const { TabPane } = Tabs;

export default function WalletManagementPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("1");
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(1);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedWalletId, setSelectedWalletId] = useState<number | null>(null);
  const [selectedCustomerName, setSelectedCustomerName] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["adminWallets", page, searchText],
    queryFn: async () => {
      const res = await walletService.getAllWallets({ page, limit: 10, search: searchText });
      return res;
    },
    keepPreviousData: true
  });

  const columns = [
    {
      title: t("ID Ví", "Wallet ID"),
      dataIndex: "id",
      key: "id",
    },
    {
      title: t("Khách hàng", "Customer"),
      key: "customerName",
      render: (text: any, record: any) => record.customer?.fullName || t("Không xác định", "Unknown"),
    },
    {
      title: t("Số điện thoại", "Phone number"),
      key: "phone",
      render: (text: any, record: any) => record.customer?.phone || "N/A",
    },
    {
      title: t("Số dư khả dụng", "Available balance"),
      dataIndex: "balance",
      key: "balance",
      render: (val: number) => <strong style={{ color: "#c8a97e" }}>{formatVnd(Number(val))}</strong>
    },
    {
      title: t("Thao tác", "Actions"),
      key: "actions",
      render: (text: any, record: any) => (
        <Button 
          type="primary" 
          icon={<EyeOutlined />} 
          onClick={() => {
            setSelectedWalletId(record.id);
            setSelectedCustomerName(record.customer?.fullName || "");
            setModalVisible(true);
          }}
        >
          {t("Lịch sử", "History")}
        </Button>
      )
    }
  ];

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ marginBottom: "20px" }}>{t("Quản lý ví khách hàng", "Customer Wallet Management")}</h2>
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab={t("Danh sách ví", "Wallet list")} key="1">
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
              <Input
                placeholder={t("Tìm theo tên, SĐT khách hàng...", "Search by customer name or phone...")}
                prefix={<SearchOutlined />}
                style={{ width: 300 }}
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            
            <Table
              columns={columns}
              dataSource={data?.data || []}
              rowKey="id"
              loading={isLoading}
              pagination={{
                current: page,
                total: data?.total || 0,
                pageSize: 10,
                onChange: (p) => setPage(p)
              }}
            />
          </TabPane>
          <TabPane tab={t("Yêu cầu rút tiền", "Withdrawal requests")} key="2">
            <WithdrawalListPage />
          </TabPane>
        </Tabs>
      </Card>

      <WalletTransactionsModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        walletId={selectedWalletId}
        customerName={selectedCustomerName || t("Khách hàng", "Customer")}
      />
    </div>
  );
}
