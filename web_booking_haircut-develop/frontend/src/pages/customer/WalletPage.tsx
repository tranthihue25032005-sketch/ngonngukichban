import { useState } from "react";
import { App, Card, List, Button, Modal, Form, Input, InputNumber, Tag, Empty, Typography, Statistic, Spin, Select } from "antd";
import { WalletOutlined, ArrowUpOutlined, ArrowDownOutlined, BankOutlined } from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../../api/axiosClient";
import dayjs from "dayjs";
import { formatVnd } from "../../lib/helper";
import { useAuth } from "../../contexts/AuthContext";
import { paymentService } from "../../services/payment.service";
import { useLanguage } from "../../contexts/LanguageContext";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import "../../assets/account-theme.css";
import "./WalletPage.css";

const { Title, Text } = Typography;

const VIETNAM_BANKS = [
  "Vietcombank (Ngân hàng Ngoại thương Việt Nam)",
  "Techcombank (Ngân hàng Kỹ thương Việt Nam)",
  "MBBank (Ngân hàng Quân đội)",
  "ACB (Ngân hàng Á Châu)",
  "VPBank (Ngân hàng Việt Nam Thịnh Vượng)",
  "TPBank (Ngân hàng Tiên Phong)",
  "VietinBank (Ngân hàng Công thương Việt Nam)",
  "BIDV (Ngân hàng Đầu tư và Phát triển)",
  "Agribank (Ngân hàng NN&PTNT)",
  "Sacombank (Ngân hàng Sài Gòn Thương Tín)",
  "VIB (Ngân hàng Quốc tế Việt Nam)",
  "HDBank (Ngân hàng Phát triển TPHCM)",
  "SHB (Ngân hàng Sài Gòn - Hà Nội)"
];

export default function WalletPage() {
  const { message } = App.useApp();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<string>('');
  const [form] = Form.useForm();
  const [topUpForm] = Form.useForm();
  const { user } = useAuth(); // Import useAuth to get user id

  // Fetch ví và giao dịch
  const { data: walletData, isLoading } = useQuery({
    queryKey: ["myWallet"],
    queryFn: async () => {
      const res = await axiosClient.get("/wallet/my-wallet");
      return res.data.data;
    },
  });

  // Gửi yêu cầu rút tiền
  const withdrawMutation = useMutation({
    mutationFn: async (values: any) => {
      const res = await axiosClient.post("/wallet/withdraw", values);
      return res.data;
    },
    onSuccess: () => {
      message.success(t("Đã gửi yêu cầu rút tiền thành công!", "Your withdrawal request has been submitted successfully!"));
      setIsWithdrawModalOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ["myWallet"] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || t("Lỗi khi yêu cầu rút tiền", "Couldn't submit your withdrawal request"));
    },
  });

  const handleWithdrawSubmit = (values: any) => {
    withdrawMutation.mutate(values);
  };

  const handleTopUpSubmit = async (values: any) => {
    try {
      const payload = {
        amount: values.amount,
        bookingCode: `TU_${user?.id}_${Date.now()}`,
        returnUrl: `${window.location.origin}/payment-result`,
      };

      if (values.paymentMethod === 'VNPAY') {
        const res = await axiosClient.post("/payment/create_payment_url", payload);
        if (res.data?.data) {
          window.location.href = res.data.data;
        }
      } else {
        // ZaloPay: hộp thoại thanh toán dùng chung, thanh toán xong tự chuyển sang trang kết quả giao dịch
        const started = await paymentService.payWithZaloPay({
          amount: Number(values.amount),
          bookingCode: payload.bookingCode,
        });
        if (started) {
          setIsTopUpModalOpen(false);
          topUpForm.resetFields();
        } else {
          message.error(t("Không tạo được link thanh toán ZaloPay", "Couldn't create the ZaloPay payment link"));
        }
      }
    } catch (error) {
      message.error(t("Lỗi khi tạo yêu cầu nạp tiền", "Couldn't create your top-up request"));
    }
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "REFUND":
      case "TOPUP":
        return <ArrowUpOutlined style={{ color: "#52c41a" }} />;
      case "PAYMENT":
      case "WITHDRAWAL":
        return <ArrowDownOutlined style={{ color: "#ff4d4f" }} />;
      default:
        return <WalletOutlined />;
    }
  };

  const getTransactionColor = (type: string) => {
    return (type === "REFUND" || type === "TOPUP") ? "#52c41a" : "#ff4d4f";
  };

  const getTransactionPrefix = (type: string) => {
    return (type === "REFUND" || type === "TOPUP") ? "+" : "-";
  };

  const getStatusTag = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <Tag color="success">{t("Thành công", "Successful")}</Tag>;
      case "PENDING":
        return <Tag color="warning">{t("Đang xử lý", "Processing")}</Tag>;
      case "REJECTED":
        return <Tag color="error">{t("Từ chối", "Declined")}</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  // Bỏ cục xoay (spinner) theo yêu cầu

  const transactions = walletData?.transactions || [];

  return (
    <div className="vf-subpage-root vf-account-page">
      <Atelier3DScene variant="contact" />
      <div className="vf-subpage-content">
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("VÍ ĐIỆN TỬ · VINTAGE FADE", "E-WALLET · VINTAGE FADE")}</div>
              <h1 className="vf-3d-headline">
                {t("Ví", "My")}
                <br />
                <em>{t("của tôi", "wallet")}</em>
              </h1>
              <p className="vf-3d-lead">
                {t("Nạp tiền, thanh toán cọc nhanh và theo dõi mọi giao dịch của bạn.", "Top up, pay deposits fast and track every transaction.")}
              </p>
            </div>
          </div>
        </section>
        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            <div className="vf-account-grid is-single">
              <div>
      <Card className="wallet-balance-card">
        <Statistic
          title={<span>{t("Số dư khả dụng", "Available balance")}</span>}
          value={walletData?.balance || 0}
          formatter={(value) => formatVnd(Number(value))}
          valueStyle={{ color: '#1b1208', fontSize: 38, fontWeight: 'bold' }}
          prefix={<WalletOutlined />}
        />
        <div style={{ marginTop: 24, display: 'flex', gap: '16px' }}>
          <Button 
            type="primary" 
            size="large" 
            icon={<ArrowUpOutlined />}
            onClick={() => setIsTopUpModalOpen(true)}
          >
            {t("Nạp tiền", "Top up")}
          </Button>
          <Button 
            type="default" 
            size="large" 
            icon={<BankOutlined />}
            onClick={() => setIsWithdrawModalOpen(true)}
            className="withdraw-btn"
            disabled={!walletData || walletData.balance < 50000}
          >
            {t("Rút tiền", "Withdraw")}
          </Button>
        </div>
        {!walletData || walletData.balance < 50000 ? (
          <div className="wallet-note">
            {t("Số dư tối thiểu để rút là 50,000đ", "The minimum balance required to withdraw is 50,000đ")}
          </div>
        ) : null}
      </Card>

      <Card title={t("Lịch sử giao dịch", "Transaction history")} className="wallet-history-card" style={{ marginTop: 24 }}>
        {transactions.length === 0 ? (
          <Empty description={t("Chưa có giao dịch nào", "No transactions yet")} />
        ) : (
          <List
            itemLayout="horizontal"
            dataSource={transactions}
            renderItem={(item: any) => (
              <List.Item>
                <List.Item.Meta
                  avatar={
                    <div className="transaction-avatar" style={{ backgroundColor: `${getTransactionColor(item.type)}20`, color: getTransactionColor(item.type) }}>
                      {getTransactionIcon(item.type)}
                    </div>
                  }
                  title={
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Text strong>
                        {item.type === "REFUND" ? t("Hoàn tiền cọc", "Deposit refund") : 
                         item.type === "PAYMENT" ? t("Thanh toán Đặt lịch", "Booking payment") : 
                         item.type === "TOPUP" ? t("Nạp tiền vào ví", "Wallet top-up") :
                         t("Rút tiền về Ngân hàng", "Withdrawal to bank")}
                      </Text>
                      <Text strong style={{ color: getTransactionColor(item.type), fontSize: 16 }}>
                        {getTransactionPrefix(item.type)}{formatVnd(Number(item.amount))}
                      </Text>
                    </div>
                  }
                  description={
                    <div>
                      <div style={{ marginBottom: 4 }}>{item.description}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {dayjs(item.createdAt).format("DD/MM/YYYY HH:mm")}
                        </Text>
                        {getStatusTag(item.status)}
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>

      <Modal
        rootClassName="vf-dark-modal"
        open={isWithdrawModalOpen}
        onCancel={() => setIsWithdrawModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleWithdrawSubmit}
          initialValues={{ amount: undefined }}
        >
          <Form.Item
            name="amount"
            label={t("Số tiền cần rút", "Withdrawal amount")}
            rules={[
              { required: true, message: t("Vui lòng nhập số tiền!", "Please enter an amount!") },
              { type: 'number', min: 50000, message: t("Số tiền rút tối thiểu là 50,000đ", "The minimum withdrawal amount is 50,000đ") },
              { type: 'number', max: walletData?.balance || 0, message: t("Số tiền rút vượt quá số dư khả dụng", "The withdrawal amount exceeds your available balance") }
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(value) => value!.replace(/\$\s?|(,*)/g, '')}
              addonAfter="VND"
            />
          </Form.Item>
          
          <Form.Item
            name="bankName"
            label={t("Ngân hàng nhận", "Receiving bank")}
            rules={[{ required: true, message: t("Vui lòng chọn Ngân hàng!", "Please select a bank!") }]}
          >
            <Select 
              showSearch 
              placeholder={t("Chọn ngân hàng nhận", "Select the receiving bank")}
              options={VIETNAM_BANKS.map(bank => ({ label: bank, value: bank }))}
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>

          <Form.Item
            name="accountNumber"
            label={t("Số tài khoản", "Account number")}
            rules={[{ required: true, message: t("Vui lòng nhập số tài khoản!", "Please enter the account number!") }]}
          >
            <Input placeholder={t("Nhập số tài khoản", "Enter the account number")} />
          </Form.Item>

          <Form.Item
            name="accountName"
            label={t("Tên chủ tài khoản", "Account holder name")}
            rules={[{ required: true, message: t("Vui lòng nhập tên chủ tài khoản!", "Please enter the account holder name!") }]}
          >
            <Input placeholder={t("VIẾT HOA KHÔNG DẤU", "UPPERCASE, NO ACCENTS")} />
          </Form.Item>
          
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
            <Button onClick={() => setIsWithdrawModalOpen(false)}>{t("Hủy", "Cancel")}</Button>
            <Button type="primary" htmlType="submit" loading={withdrawMutation.isPending}>
              {t("Xác nhận rút tiền", "Confirm withdrawal")}
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        rootClassName="vf-dark-modal"
        open={isTopUpModalOpen}
        onCancel={() => {
          setIsTopUpModalOpen(false);
          setSelectedPayment('');
          topUpForm.resetFields();
        }}
        footer={null}
      >
        <Form
          form={topUpForm}
          layout="vertical"
          onFinish={handleTopUpSubmit}
        >
          <Form.Item
            name="amount"
            label={t("Số tiền cần nạp", "Top-up amount")}
            rules={[
              { required: true, message: t("Vui lòng nhập số tiền!", "Please enter an amount!") },
              { type: "number", min: 10000, message: t("Số tiền tối thiểu là 10,000đ", "The minimum amount is 10,000đ") },
            ]}
          >
            <InputNumber
              style={{ width: "100%" }}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
              parser={(value) => value!.replace(/\$\s?|(,*)/g, "") as unknown as number}
              addonAfter="VND"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="paymentMethod"
            label={t("Phương thức thanh toán", "Payment method")}
            rules={[{ required: true, message: t("Vui lòng chọn phương thức!", "Please select a payment method!") }]}
          >
            <div style={{ display: "flex", gap: "16px" }}>
              <Button
                                size="large"
                className={`vf-pay-method-btn${selectedPayment === "VNPAY" ? " is-selected" : ""}`}
                style={{
                  flex: 1,
                  height: "auto",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
                onClick={() => {
                  setSelectedPayment("VNPAY");
                  topUpForm.setFieldsValue({ paymentMethod: "VNPAY" });
                }}
              >
                <img src="https://vinadesign.vn/uploads/images/2023/05/vnpay-logo-vinadesign-25-12-57-55.jpg" alt="VNPAY" style={{ height: "32px", objectFit: "contain", marginBottom: "8px" }} />
                <div style={{ fontSize: "16px", fontWeight: "bold", color: "#fff" }}>VNPAY</div>
              </Button>
              <Button
                                size="large"
                className={`vf-pay-method-btn${selectedPayment === "ZALOPAY" ? " is-selected" : ""}`}
                style={{
                  flex: 1,
                  height: "auto",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
                onClick={() => {
                  setSelectedPayment("ZALOPAY");
                  topUpForm.setFieldsValue({ paymentMethod: "ZALOPAY" });
                }}
              >
                <img src="https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ZaloPay-Square.png" alt="ZaloPay" style={{ height: "32px", objectFit: "contain", marginBottom: "8px", borderRadius: "8px" }} />
                <div style={{ fontSize: "16px", fontWeight: "bold", color: "#fff" }}>ZaloPay</div>
              </Button>
            </div>
          </Form.Item>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "24px" }}>
            <Button onClick={() => setIsTopUpModalOpen(false)}>{t("Hủy", "Cancel")}</Button>
            <Button type="primary" htmlType="submit">
              {t("Tiếp tục thanh toán", "Continue to payment")}
            </Button>
          </div>
        </Form>
      </Modal>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}