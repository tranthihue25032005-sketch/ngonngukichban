import { useEffect, useState } from "react";
import { Modal, Button, Divider, Select, Radio, InputNumber, Input, Alert, message, Space } from "antd";
import { walletService } from "../../../services/wallet.service";
import { formatVND } from "../../../lib/helper";
import { useQuery } from "@tanstack/react-query";
import { voucherService } from "../../../services/voucher.service";
import { bookingService } from "../../../services/booking.service";
import { useLanguage } from "../../../contexts/LanguageContext";

interface PaymentConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (payload: any) => void;
    isPending: boolean;
    originalPrice?: number;
    finalPrice?: number;
    paidAmount: number;
    depositAmount?: number;
    previouslyPaid?: number;
    calcRemainingAmount: number;
    initialVoucherId?: number | null;
    initialVoucherCode?: string | null;
    bookingId?: number;
    customerId?: number;
    bookingCode?: string;
}

export default function PaymentConfirmationModal({
    isOpen,
    onClose,
    onConfirm,
    isPending,
    originalPrice,
    finalPrice: propFinalPrice = 0,
    paidAmount,
    depositAmount = 0,
    previouslyPaid = 0,
    calcRemainingAmount: propCalcRemainingAmount,
    initialVoucherId,
    initialVoucherCode,
    bookingId,
    customerId,
    bookingCode
}: PaymentConfirmationModalProps) {
    const { t } = useLanguage();
    const [localVoucherId, setLocalVoucherId] = useState<number | null>(initialVoucherId || null);
    const [paymentStatusAction, setPaymentStatusAction] = useState<string>("FULL"); // FULL, PARTIAL, CUSTOMER_NOT_PAID
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("CASH"); // CASH, BANK_TRANSFER, WALLET, VNPAY, ZALOPAY, CASH_AND_BANK_TRANSFER
    const [partialAmount, setPartialAmount] = useState<number>(0);
    const [cashAmount, setCashAmount] = useState<number>(0);
    const [bankAmount, setBankAmount] = useState<number>(0);
    const [note, setNote] = useState<string>("");

    const [walletOtp, setWalletOtp] = useState<string>("");
    const [isSendingOtp, setIsSendingOtp] = useState<boolean>(false);

    useEffect(() => {
        if (isOpen) {
            setLocalVoucherId(initialVoucherId || null);
            setPaymentStatusAction("FULL");
            setSelectedPaymentMethod("CASH");
            setNote("");
            setPartialAmount(0);
            setCashAmount(0);
            setBankAmount(0);
            setBankAmount(0);
            setWalletOtp("");
            setIsSendingOtp(false);
        }
    }, [isOpen, initialVoucherId]);

    const { data: walletData, error: walletError } = useQuery({
        queryKey: ["adminCustomerWallet", customerId],
        queryFn: () => walletService.getCustomerWalletForAdmin(customerId as number),
        enabled: !!customerId && selectedPaymentMethod === "WALLET",
        retry: false,
    });
    const walletErrorMsg = (walletError as any)?.response?.data?.message || (walletError ? t("Không thể tải thông tin ví", "Unable to load wallet information") : null);

    const handleSendOtp = async () => {
        if (!customerId) return;
        try {
            setIsSendingOtp(true);
            await walletService.sendAdminPaymentOtp(customerId);
            message.success(t('Đã gửi mã OTP đến email của khách hàng.', "OTP code has been sent to the customer's email."));
        } catch (error: any) {
            message.error(error?.response?.data?.message || t('Lỗi gửi OTP', 'Failed to send OTP'));
        } finally {
            setIsSendingOtp(false);
        }
    };

    const { data: vouchersData } = useQuery({
        queryKey: ["vouchers", "admin"],
        queryFn: () => voucherService.getVouchers({ limit: 100 }),
        enabled: isOpen,
    });

    const allVouchers = vouchersData?.vouchers?.filter((v: any) => v.status === "ACTIVE") || [];

    const { data: previewData, isLoading: isPreviewLoading } = useQuery({
        queryKey: ["checkoutPreview", bookingId, localVoucherId],
        queryFn: () => bookingService.getCheckoutPreview(bookingId as number, localVoucherId),
        enabled: isOpen && !!bookingId,
    });

    const subtotal = previewData?.subtotal || originalPrice;
    const computedDiscount = previewData?.discountAmount || 0;
    const finalPrice = previewData?.finalAmount ?? propFinalPrice;
    const calcRemainingAmount = Math.max(0, finalPrice - paidAmount);
    const isVoucherValid = previewData?.voucher ? previewData.voucher.isValid : true;
    const voucherMessage = previewData?.voucher?.message || "";

    useEffect(() => {
        if (isOpen && calcRemainingAmount > 0) {
             if (paymentStatusAction === 'PARTIAL') {
                 // Do not override user input if they are typing
             }
        }
    }, [isOpen, calcRemainingAmount, paymentStatusAction]);

    const handleConfirm = () => {
        let payments: any[] = [];
        let finalAmountToPay = 0;

        if (paymentStatusAction === "FULL") {
            finalAmountToPay = calcRemainingAmount;
        } else if (paymentStatusAction === "PARTIAL") {
            finalAmountToPay = partialAmount;
        }

        if (paymentStatusAction !== "CUSTOMER_NOT_PAID") {
             if (selectedPaymentMethod === "CASH_AND_BANK_TRANSFER") {
                  payments = [
                      { method: "CASH", amount: cashAmount },
                      { method: "BANK_TRANSFER", amount: bankAmount }
                  ];
             } else {
                  payments = [
                      { method: selectedPaymentMethod, amount: finalAmountToPay }
                  ];
             }
        }

        const payload = {
            voucherId: localVoucherId,
            note,
            paymentStatusAction,
            payments,
            ...(selectedPaymentMethod === "WALLET" ? { walletOtp } : {})
        };

        onConfirm(payload);
    };

    // Validation
    const isSubmitDisabled = () => {
        if (!isVoucherValid) return true;
        if (paymentStatusAction === "CUSTOMER_NOT_PAID") {
            if (!note.trim()) return true; // require note
            return false;
        }
        
        const targetAmount = paymentStatusAction === "FULL" ? calcRemainingAmount : partialAmount;
        if (targetAmount <= 0) return true;
        if (paymentStatusAction === "PARTIAL" && targetAmount > calcRemainingAmount) return true;

        if (selectedPaymentMethod === "CASH_AND_BANK_TRANSFER") {
            if ((cashAmount || 0) + (bankAmount || 0) !== targetAmount) return true;
        }

        if (selectedPaymentMethod === "WALLET") {
            if (!walletData?.data || walletData.data.balance < targetAmount) return true;
            if (walletOtp.length !== 6) return true;
        }

        return false;
    };

    return (
        <Modal
            title={bookingCode ? t(`Xác nhận thanh toán cho lịch hẹn ${bookingCode}`, `Confirm payment for booking ${bookingCode}`) : t("Xác nhận thanh toán", "Confirm payment")}
            open={isOpen}
            onCancel={onClose}
            width={600}
            footer={[
                <Button key="cancel" onClick={onClose}>{t("Hủy", "Cancel")}</Button>,
                <Button 
                    key="submit" 
                    type="primary" 
                    loading={isPending || isPreviewLoading}
                    onClick={handleConfirm}
                    className="bg-green-600"
                    disabled={isSubmitDisabled()}
                >
                    {t("Xác nhận", "Confirm")}
                </Button>
            ]}
        >
            <div className="flex flex-col gap-4 py-4 max-h-[70vh] overflow-y-auto pr-2">
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg flex flex-col gap-2">
                    <div className="flex justify-between">
                        <span className="text-gray-600">{t("Tổng tiền dịch vụ:", "Service subtotal:")}</span>
                        <span className="font-semibold text-gray-800">{formatVND(subtotal)}</span>
                    </div>
                    {computedDiscount > 0 && (
                        <div className="flex justify-between">
                            <span className="text-gray-600">{t("Giảm giá (Voucher):", "Discount (Voucher):")}</span>
                            <span className="font-semibold text-green-600">-{formatVND(computedDiscount)}</span>
                        </div>
                    )}
                    <div className="flex justify-between">
                        <span className="text-gray-600">{t("Thành tiền:", "Total amount:")}</span>
                        <span className="font-semibold text-gray-800">{formatVND(finalPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">{t("Tiền cọc:", "Deposit:")}</span>
                        <span className="font-semibold text-gray-800">{formatVND(depositAmount)}</span>
                    </div>
                    {previouslyPaid > 0 && (
                        <div className="flex justify-between">
                            <span className="text-gray-600">{t("Đã thanh toán thêm (lần trước):", "Previously paid:")}</span>
                            <span className="font-semibold text-gray-800">{formatVND(previouslyPaid)}</span>
                        </div>
                    )}
                    <Divider className="my-1" />
                    <div className="flex justify-between text-lg">
                        <span className="font-bold text-gray-900">{t("Còn thanh toán thêm:", "Remaining balance:")}</span>
                        <span className="font-bold text-red-600">{formatVND(calcRemainingAmount)}</span>
                    </div>
                </div>

                <div>
                    <div className="mb-4">
                        <span className="text-gray-600 text-sm font-medium mr-2">{t("Voucher khách chọn ban đầu:", "Customer's initial voucher:")}</span>
                        {initialVoucherCode ? (
                            <span className="font-semibold text-blue-700 bg-blue-100 px-2 py-1 rounded">
                                {initialVoucherCode}
                            </span>
                        ) : (
                            <span className="font-semibold text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                {t("Không sử dụng", "Not used")}
                            </span>
                        )}
                    </div>
                    <label className="block text-sm font-semibold mb-2">{t("Áp dụng Voucher (nếu có):", "Apply Voucher (if any):")}</label>
                    <Select
                        className="w-full mb-2"
                        allowClear
                        placeholder={t("Chọn voucher để áp dụng...", "Select a voucher to apply...")}
                        value={localVoucherId}
                        onChange={(value) => setLocalVoucherId(value || null)}
                        options={allVouchers.map((v: any) => {
                            const isEligible = subtotal >= Number(v.minOrderAmount || 0);
                            let discountText = '';
                            if (v.discountType === 'PERCENT') {
                                discountText = v.discountValue + '%';
                                if (v.maxDiscountAmount && Number(v.maxDiscountAmount) > 0) {
                                    discountText += t(` (Tối đa ${formatVND(v.maxDiscountAmount)})`, ` (Max ${formatVND(v.maxDiscountAmount)})`);
                                }
                            } else {
                                discountText = formatVND(v.discountValue);
                            }
                            return {
                                value: v.id,
                                disabled: !isEligible,
                                label: t(`${v.code} - Giảm ${discountText} (Tối thiểu ${formatVND(v.minOrderAmount || 0)}) ${isEligible ? '✅' : '❌'}`, `${v.code} - ${discountText} off (Min. ${formatVND(v.minOrderAmount || 0)}) ${isEligible ? '✅' : '❌'}`)
                            };
                        })}
                    />
                    
                    {previewData?.voucher && (
                        isVoucherValid ? (
                            <Alert type="success" showIcon message={t(`Voucher ${previewData.voucher.code} hợp lệ và đã được áp dụng.`, `Voucher ${previewData.voucher.code} is valid and has been applied.`)} />
                        ) : (
                            <Alert type="error" showIcon message={t(`Voucher không hợp lệ: ${voucherMessage}`, `Invalid voucher: ${voucherMessage}`)} />
                        )
                    )}
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                    <label className="block text-sm font-semibold mb-3">{t("Tình trạng thanh toán:", "Payment status:")}</label>
                    <Radio.Group 
                        value={paymentStatusAction} 
                        onChange={(e) => {
                             setPaymentStatusAction(e.target.value);
                             if (e.target.value === "PARTIAL") setPartialAmount(calcRemainingAmount);
                        }}
                        className="flex flex-col gap-2 w-full mb-4"
                    >
                        <Radio value="FULL">{t(`Thanh toán đầy đủ (${formatVND(calcRemainingAmount)})`, `Full payment (${formatVND(calcRemainingAmount)})`)}</Radio>
                        <Radio value="PARTIAL">{t("Thanh toán một phần", "Partial payment")}</Radio>
                        <Radio value="CUSTOMER_NOT_PAID">{t("Khách chưa thanh toán / Ghi nợ", "Unpaid / Debt")}</Radio>
                    </Radio.Group>

                    {paymentStatusAction === "PARTIAL" && (
                        <div className="mb-4 pl-6">
                            <label className="block text-sm text-gray-600 mb-1">{t("Nhập số tiền khách trả lần này:", "Enter amount paid this time:")}</label>
                            <InputNumber 
                                className="w-full!"
                                min={0} 
                                max={calcRemainingAmount}
                                value={partialAmount}
                                onChange={(val) => setPartialAmount(val || 0)}
                                formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={value => value!.replace(/\$\s?|(,*)/g, '') as any}
                                addonAfter={t("VNĐ", "VND")}
                            />
                        </div>
                    )}

                    {paymentStatusAction !== "CUSTOMER_NOT_PAID" && (
                        <>
                            <Divider className="my-3"/>
                            <label className="block text-sm font-semibold mb-2">{t("Phương thức thanh toán:", "Payment method:")}</label>
                            <Select
                                className="w-full mb-3"
                                value={selectedPaymentMethod}
                                onChange={(val) => {
                                     setSelectedPaymentMethod(val);
                                     if (val === "CASH_AND_BANK_TRANSFER") {
                                         const targetAmount = paymentStatusAction === "FULL" ? calcRemainingAmount : partialAmount;
                                         setCashAmount(targetAmount);
                                         setBankAmount(0);
                                     }
                                }}
                                options={[
                                    { value: 'CASH', label: t('Tiền mặt', 'Cash') },
                                    { value: 'CASH_AND_BANK_TRANSFER', label: t('Tiền mặt + Chuyển khoản', 'Cash + Bank transfer') },
                                    { value: 'WALLET', label: t('Ví khách hàng', 'Customer wallet') },
                                    { value: 'VNPAY', label: 'VNPay' },
                                    { value: 'ZALOPAY', label: 'ZaloPay' },
                                ]}
                            />

                            {selectedPaymentMethod === "CASH_AND_BANK_TRANSFER" && (
                                <div className="flex gap-4 mb-2 bg-gray-50 p-3 rounded">
                                    <div className="flex-1">
                                        <label className="block text-xs text-gray-500 mb-1">{t("Tiền mặt", "Cash")}</label>
                                        <InputNumber 
                                            className="w-full"
                                            min={0}
                                            value={cashAmount}
                                            onChange={(val) => {
                                                const cash = val || 0;
                                                const targetAmount = paymentStatusAction === "FULL" ? calcRemainingAmount : partialAmount;
                                                setCashAmount(cash);
                                                setBankAmount(Math.max(0, targetAmount - cash));
                                            }}
                                            formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-xs text-gray-500 mb-1">{t("Chuyển khoản", "Bank transfer")}</label>
                                        <InputNumber 
                                            className="w-full"
                                            min={0}
                                            value={bankAmount}
                                            onChange={(val) => {
                                                const bank = val || 0;
                                                const targetAmount = paymentStatusAction === "FULL" ? calcRemainingAmount : partialAmount;
                                                setBankAmount(bank);
                                                setCashAmount(Math.max(0, targetAmount - bank));
                                            }}
                                            formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                        />
                                    </div>
                                </div>
                            )}

                            {selectedPaymentMethod === 'WALLET' && (
                                <div className="flex flex-col gap-3 mb-2 bg-blue-50 border border-blue-100 p-3 rounded">
                                    {walletErrorMsg ? (
                                        <Alert message={walletErrorMsg} type="error" showIcon />
                                    ) : (
                                        <>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">{t("Số dư ví:", "Wallet balance:")}</span>
                                                <span className="font-semibold text-blue-600">{walletData?.data ? formatVND(walletData.data.balance) : t('Đang tải...', 'Loading...')}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">{t("Chủ ví:", "Wallet owner:")}</span>
                                                <span className="font-medium">{walletData?.data?.customer?.fullName || 'N/A'}</span>
                                            </div>
                                            {walletData?.data && walletData.data.balance < (paymentStatusAction === 'FULL' ? calcRemainingAmount : partialAmount) && (
                                                <Alert message={t("Số dư ví không đủ để thanh toán", "Insufficient wallet balance for payment")} type="error" showIcon />
                                            )}
                                            <Divider className="my-1" />
                                            <div className="flex flex-col gap-2">
                                                <label className="text-sm text-gray-700">{t("Xác thực OTP (gửi về email khách):", "OTP verification (sent to customer's email):")}</label>
                                                <Space>
                                                    <Input 
                                                        placeholder={t("Nhập mã OTP 6 số", "Enter 6-digit OTP")} 
                                                        maxLength={6} 
                                                        value={walletOtp} 
                                                        onChange={(e) => setWalletOtp(e.target.value.replace(/[^\d]/g, ''))}
                                                        style={{ width: 150 }}
                                                    />
                                                    <Button 
                                                        type="default" 
                                                        onClick={handleSendOtp} 
                                                        loading={isSendingOtp}
                                                        disabled={!walletData?.data || walletData.data.balance < (paymentStatusAction === 'FULL' ? calcRemainingAmount : partialAmount)}
                                                    >
                                                        {t("Gửi mã OTP", "Send OTP")}
                                                    </Button>
                                                </Space>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                    
                    <Divider className="my-3"/>
                    <label className="block text-sm font-semibold mb-2">{t("Ghi chú hóa đơn", "Invoice note")} {paymentStatusAction === 'CUSTOMER_NOT_PAID' && <span className="text-red-500!">*</span>}</label>
                    <Input.TextArea 
                        rows={3} 
                        placeholder={paymentStatusAction === 'CUSTOMER_NOT_PAID' ? t("Vui lòng nhập lý do khách chưa thanh toán...", "Please enter the reason the customer has not paid...") : t("Nhập ghi chú hóa đơn (không bắt buộc)...", "Enter invoice note (optional)...")}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                    />
                </div>
            </div>
        </Modal>
    );
}
