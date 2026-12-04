import { Card, Typography, Table, Tag, Input, Space, Button, Avatar, Modal, Descriptions, Tabs } from "antd";
import { useQuery } from "@tanstack/react-query";
import axiosClient from "../../../api/axiosClient";
import type { IUser } from "../../../types/user";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined, UserOutlined, PhoneOutlined, MailOutlined, EyeOutlined } from "@ant-design/icons";
import { useState } from "react";
import dayjs from "dayjs";
import { useVouchers } from "../../../hooks/useVouchers";
import { useLanguage } from "../../../contexts/LanguageContext";

const { Title, Text } = Typography;

const CustomerBookingsTab = ({ customerId }: { customerId: number }) => {
  const { t } = useLanguage();
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["customer-bookings", customerId],
    queryFn: () => axiosClient.get(`/bookings?customerId=${customerId}`).then(r => r.data)
  });
  const columns = [
    { title: t("Mã lịch", "Booking Code"), dataIndex: "booking_code", key: "code" },
    { title: t("Ngày đặt", "Booking Date"), dataIndex: "booking_date", key: "date", render: (v: string) => dayjs(v).format("DD/MM/YYYY") },
    { title: t("Tổng tiền", "Total Amount"), dataIndex: "total_amount", key: "amount", render: (v: number) => v ? `${v.toLocaleString()}đ` : "-" },
    { title: t("Trạng thái", "Status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color="blue">{s}</Tag> }
  ];
  return <Table columns={columns} dataSource={bookings} rowKey="id" size="small" pagination={{ pageSize: 5 }} loading={isLoading} />;
};

const CustomerPaymentsTab = ({ customerId }: { customerId: number }) => {
  const { t } = useLanguage();
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["customer-bookings", customerId],
    queryFn: () => axiosClient.get(`/bookings?customerId=${customerId}`).then(r => r.data)
  });
  const paidBookings = bookings.filter((b: any) => b.payment_status && b.payment_status !== "UNPAID");
  const columns = [
    { title: t("Mã lịch", "Booking Code"), dataIndex: "booking_code", key: "code" },
    { title: t("Số tiền", "Amount"), dataIndex: "total_amount", key: "amount", render: (v: number) => v ? `${v.toLocaleString()}đ` : "-" },
    { title: t("PTTT", "Payment Method"), dataIndex: "paymentMethod", key: "paymentMethod", render: (v: string) => <Tag>{v || "CASH"}</Tag> },
    { title: t("Trạng thái thanh toán", "Payment Status"), dataIndex: "payment_status", key: "payment_status", render: (s: string) => <Tag color="green">{s}</Tag> }
  ];
  return <Table columns={columns} dataSource={paidBookings} rowKey="id" size="small" pagination={{ pageSize: 5 }} loading={isLoading} />;
};

const CustomerReviewsTab = ({ customerId }: { customerId: number }) => {
  const { t } = useLanguage();
  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["customer-reviews", customerId],
    queryFn: () => axiosClient.get(`/reviews?customerId=${customerId}`).then(r => r.data)
  });
  const columns = [
    { title: t("Mã lịch", "Booking Code"), dataIndex: "bookingId", key: "bookingId", render: (v: number) => `#${v}` },
    { title: t("Đánh giá", "Rating"), dataIndex: "barberRating", key: "rating", render: (v: number) => t(`${v} sao`, `${v} ${v === 1 ? "star" : "stars"}`) },
    { title: t("Nội dung", "Comment"), dataIndex: "comment", key: "comment" }
  ];
  return <Table columns={columns} dataSource={reviews} rowKey="id" size="small" pagination={{ pageSize: 5 }} loading={isLoading} />;
};

const CustomerVouchersTab = ({ customerId }: { customerId: number }) => {
  const { t } = useLanguage();
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["customer-bookings", customerId],
    queryFn: () => axiosClient.get(`/bookings?customerId=${customerId}`).then(r => r.data)
  });
  const { data: vouchers = [] } = useVouchers();

  const bookingsWithVoucher = bookings.filter((b: any) => b.voucher_id);
  const columns = [
    { title: t("Mã lịch", "Booking Code"), dataIndex: "booking_code", key: "code" },
    { 
      title: t("Mã Voucher", "Voucher Code"), 
      dataIndex: "voucher_id", 
      key: "voucher_id", 
      render: (v: number, record: any) => {
        const voucherInfo = record.voucher || vouchers.find((x: any) => x.id === v);
        if (voucherInfo && voucherInfo.code) {
          return <Tag color="orange" className="font-semibold">{voucherInfo.code}</Tag>;
        }
        return <Tag color="orange">#{v}</Tag>;
      } 
    },
    { title: t("Tiền giảm", "Discount"), dataIndex: "discount_amount", key: "discount_amount", render: (v: number) => v ? <span className="text-green-600 font-medium">{v.toLocaleString()}đ</span> : "-" }
  ];
  return <Table columns={columns} dataSource={bookingsWithVoucher} rowKey="id" size="small" pagination={{ pageSize: 5 }} loading={isLoading} />;
};

export default function CustomerListPage() {
  const { t } = useLanguage();
  const [searchText, setSearchText] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<IUser | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: customers = [], isLoading } = useQuery<IUser[]>({
    queryKey: ["customers-list"],
    queryFn: () => axiosClient.get("/users?role=customer").then(r => r.data),
    staleTime: 1000 * 60 * 5,
  });

  const filteredCustomers = customers.filter(c => 
    c.fullName?.toLowerCase().includes(searchText.toLowerCase()) || 
    c.phone?.includes(searchText)
  );

  const columns: ColumnsType<IUser> = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 60,
      render: (id) => <span className="text-gray-500">#{id}</span>
    },
    {
      title: t("Khách hàng", "Customer"),
      dataIndex: "fullName",
      key: "fullName",
      render: (text, record) => (
        <Space>
          {record.avatarUrl || record.avatar ? (
            <Avatar src={record.avatarUrl || record.avatar} size={32} />
          ) : (
            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-[#5D87FF]">
              <UserOutlined />
            </div>
          )}
          <span className="font-semibold text-gray-800">{text}</span>
        </Space>
      )
    },
    {
      title: t("Liên hệ", "Contact"),
      key: "contact",
      render: (_, record) => (
        <div className="flex flex-col gap-2">
          <span className="text-gray-700 flex items-center gap-2"><PhoneOutlined className="text-gray-400" /> {record.phone}</span>
          {record.email && <span className="text-gray-500 text-sm flex items-center gap-2"><MailOutlined className="text-gray-400" /> {record.email}</span>}
        </div>
      )
    },
    {
      title: t("Giới tính", "Gender"),
      dataIndex: "gender",
      key: "gender",
      render: (gender) => (
        <span className="capitalize">{gender === "male" ? t("Nam", "Male") : gender === "female" ? t("Nữ", "Female") : t("Khác", "Other")}</span>
      )
    },
    {
      title: t("Trạng thái", "Status"),
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "ACTIVE" ? "success" : "default"}>
          {status === "ACTIVE" ? t("Hoạt động", "Active") : t("Ngừng hoạt động", "Inactive")}
        </Tag>
      )
    },
    {
      title: t("Hành động", "Actions"),
      key: "action",
      align: "center",
      render: (_, record) => (
        <Button 
          type="text" 
          className="text-[#5D87FF]" 
          icon={<EyeOutlined />} 
          onClick={() => {
            setSelectedCustomer(record);
            setIsModalOpen(true);
          }}
        >
          {t("Chi tiết", "Details")}
        </Button>
      )
    }
  ];

  return (
    <div>
      <div className="card w-100 position-relative overflow-hidden mb-4 border-0 shadow-sm rounded-xl">
        <div className="card-body p-4 bg-white">
          <div className="flex justify-between items-center">
            <div>
              <Title level={4} className="mb-1 m-0 text-gray-800 font-bold">{t("Khách hàng", "Customers")}</Title>
              <Text className="text-gray-500">{t("Quản lý danh sách và thông tin liên hệ của khách hàng", "Manage customer list and contact information")}</Text>
            </div>
          </div>
        </div>
      </div>
      
      <Card bordered={false} className="shadow-sm rounded-xl">
        <div className="mb-4">
          <Input 
            prefix={<SearchOutlined className="text-gray-400" />} 
            placeholder={t("Tìm kiếm theo tên hoặc số điện thoại...", "Search by name or phone number...")} 
            size="large"
            className="w-full md:w-1/3 rounded-lg"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <Table
          columns={columns}
          dataSource={filteredCustomers}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          className="custom-table"
        />
      </Card>

      <Modal
        title={<span className="text-lg font-bold text-gray-800">{t("Chi tiết khách hàng", "Customer Details")}</span>}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setIsModalOpen(false)} className="bg-[#5D87FF] rounded-lg">
            {t("Đóng", "Close")}
          </Button>
        ]}
        width={800}
        centered
        className="customer-detail-modal"
      >
        {selectedCustomer && (
          <Tabs defaultActiveKey="1" className="mt-4">
            <Tabs.TabPane tab={t("Thông tin chung", "General Info")} key="1">
              <div className="flex flex-col gap-6">
                <div className="flex items-center gap-4 bg-[#F8F9FA] p-4 rounded-xl border border-gray-100">
                  {selectedCustomer.avatarUrl || selectedCustomer.avatar ? (
                    <Avatar src={selectedCustomer.avatarUrl || selectedCustomer.avatar} size={64} className="shadow-sm" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center text-[#5D87FF] text-2xl shadow-sm">
                      <UserOutlined />
                    </div>
                  )}
                  <div>
                    <h4 className="text-xl font-bold text-gray-800 m-0">{selectedCustomer.fullName}</h4>
                    <div className="text-gray-500 mt-1">ID: #{selectedCustomer.id}</div>
                  </div>
                  <div className="ml-auto">
                    <Tag color={selectedCustomer.status === "ACTIVE" ? "success" : "default"} className="px-3 py-1 rounded-md text-sm font-medium">
                      {selectedCustomer.status === "ACTIVE" ? t("Hoạt động", "Active") : t("Ngừng hoạt động", "Inactive")}
                    </Tag>
                  </div>
                </div>

                <Descriptions bordered column={1} size="middle" className="rounded-lg overflow-hidden shadow-sm">
                  <Descriptions.Item label={<span className="font-medium text-gray-600">{t("Số điện thoại", "Phone Number")}</span>}>
                    <span className="font-semibold text-gray-800">{selectedCustomer.phone}</span>
                  </Descriptions.Item>
                  <Descriptions.Item label={<span className="font-medium text-gray-600">Email</span>}>
                    {selectedCustomer.email ? (
                      <span className="text-gray-800">{selectedCustomer.email}</span>
                    ) : (
                      <span className="text-gray-400 italic">{t("Chưa cập nhật", "Not updated")}</span>
                    )}
                  </Descriptions.Item>
                  <Descriptions.Item label={<span className="font-medium text-gray-600">{t("Giới tính", "Gender")}</span>}>
                    <span className="capitalize text-gray-800">
                      {selectedCustomer.gender === "male" ? t("Nam", "Male") : selectedCustomer.gender === "female" ? t("Nữ", "Female") : t("Khác", "Other")}
                    </span>
                  </Descriptions.Item>
                  <Descriptions.Item label={<span className="font-medium text-gray-600">{t("Ngày sinh", "Date of Birth")}</span>}>
                    {selectedCustomer.dob ? (
                      <span className="text-gray-800">{dayjs(selectedCustomer.dob).format("DD/MM/YYYY")}</span>
                    ) : (
                      <span className="text-gray-400 italic">{t("Chưa cập nhật", "Not updated")}</span>
                    )}
                  </Descriptions.Item>
                </Descriptions>
              </div>
            </Tabs.TabPane>
            
            <Tabs.TabPane tab={t("Lịch sử đặt lịch", "Booking History")} key="2">
              <CustomerBookingsTab customerId={selectedCustomer.id} />
            </Tabs.TabPane>
            
            <Tabs.TabPane tab={t("Lịch sử thanh toán", "Payment History")} key="3">
              <CustomerPaymentsTab customerId={selectedCustomer.id} />
            </Tabs.TabPane>
            
            <Tabs.TabPane tab={t("Đánh giá của khách", "Customer Reviews")} key="4">
              <CustomerReviewsTab customerId={selectedCustomer.id} />
            </Tabs.TabPane>
            
            <Tabs.TabPane tab={t("Voucher đã sử dụng", "Used Vouchers")} key="5">
              <CustomerVouchersTab customerId={selectedCustomer.id} />
            </Tabs.TabPane>
          </Tabs>
        )}
      </Modal>
    </div>
  );
}
