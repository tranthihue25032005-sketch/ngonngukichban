import { useEffect, useState } from "react";
import type { IVoucher } from "../../../types/voucher";
import { useVouchers } from "../../../hooks/useVouchers";
import { formatVND } from "../../../lib/helper";
import { useBooking } from "../../../contexts/useBooking";
import { useLanguage, tl } from "../../../contexts/LanguageContext";

interface VoucherCardProps {
  title?: string;
}



export default function VoucherCard({
  title: titleProp,
}: VoucherCardProps) {
  const { t } = useLanguage();
  const title = titleProp ?? t("Mã giảm giá", "Discount code");
  const { data: vouchers = [] as IVoucher[], isLoading } = useVouchers();
  const {
    selectedServices,
    totalAmount,
    selectedVoucher,
    setSelectedVoucher,
    invalidatedVoucher,
    acknowledgeVoucherInvalidated,
  } = useBooking();
  const hasServices = selectedServices.length > 0;

  // Mô tả voucher theo ngôn ngữ hiện tại (tiếng Việt giữ nguyên hàm helper)
  const describeVoucher = (v: IVoucher): string => {
    const num = (n: number) => new Intl.NumberFormat("vi-VN").format(n);
    const discountText =
      v.discountType === "PERCENT"
        ? t(
            `Giảm ${v.discountValue}% tối đa ${num(v.maxDiscountAmount || 0)}đ`,
            `${v.discountValue}% off, up to ${num(v.maxDiscountAmount || 0)}đ`,
          )
        : t(`Giảm ${num(v.discountValue)}đ`, `${num(v.discountValue)}đ off`);
    const minOrderText =
      v.minOrderAmount > 0
        ? t(` · Đơn tối thiểu ${num(v.minOrderAmount)}đ`, ` · Min. order ${num(v.minOrderAmount)}đ`)
        : "";
    return discountText + minOrderText;
  };
  type Notice = { kind: "success" | "info" | "warning"; text: string };
  const [notice, setNotice] = useState<Notice | null>(null);
  const [inputCode, setInputCode] = useState("");

  // Lọc voucher ACTIVE, chia 2 nhóm theo tổng tiền DV hiện tại.
  const activeVouchers = vouchers.filter((v) => v.status === "ACTIVE");
  const eligibleVouchers = activeVouchers.filter(
    (v) => hasServices && totalAmount >= v.minOrderAmount,
  );
  const lockedVouchers = activeVouchers.filter(
    (v) => hasServices && totalAmount < v.minOrderAmount,
  );
  // Trước khi chọn DV: show tất cả voucher ACTIVE nhưng đều locked.
  const showAllLocked = !hasServices ? activeVouchers : lockedVouchers;

  // Hiển thị toast khi voucher bị gỡ tự động do không đủ điều kiện
  useEffect(() => {
    if (invalidatedVoucher) {
      setNotice({ kind: "warning", text: tl("Voucher không còn đủ điều kiện", "This voucher is no longer eligible") });
      acknowledgeVoucherInvalidated();
    }
  }, [invalidatedVoucher, acknowledgeVoucherInvalidated]);

  const handleApply = (v: IVoucher) => {
    if (selectedVoucher?.id === v.id) {
      setSelectedVoucher(null);
      setNotice({ kind: "info", text: t("Đã bỏ áp dụng mã giảm giá", "Discount code removed") });
      return;
    }
    setSelectedVoucher(v);
    setNotice({ kind: "success", text: t("Áp dụng voucher thành công", "Voucher applied successfully") });
  };

  const handleManualApply = () => {
    if (!inputCode.trim()) {
      setNotice({ kind: "warning", text: t("Vui lòng nhập mã giảm giá", "Please enter a discount code") });
      return;
    }
    const code = inputCode.trim().toUpperCase();
    
    if (!hasServices) {
      setNotice({ kind: "warning", text: t("Vui lòng chọn dịch vụ trước khi áp dụng mã", "Please select a service before applying a code") });
      return;
    }

    const found = activeVouchers.find((v) => v.code === code);
    if (!found) {
      setNotice({ kind: "warning", text: t("Mã giảm giá không hợp lệ hoặc đã hết hạn", "This discount code is invalid or has expired") });
      return;
    }

    if (totalAmount < found.minOrderAmount) {
      setNotice({ kind: "warning", text: t(`Cần thêm ${formatVND(found.minOrderAmount - totalAmount)} để sử dụng mã này`, `Add ${formatVND(found.minOrderAmount - totalAmount)} more to use this code`) });
      return;
    }

    setSelectedVoucher(found);
    setNotice({ kind: "success", text: t("Áp dụng mã giảm giá thành công", "Discount code applied successfully") });
    setInputCode("");
  };

  // Auto-clear banner sau 3.5s
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <>

      <div className="vc-card">
        <div className="vc-header">
          <span className="vc-bar" />
          <h2 className="vc-title">{title}</h2>
        </div>

        <div className="vc-item vc-input-item" style={{ marginBottom: notice ? '0' : '16px' }}>
          <input 
            type="text" 
            className="vc-input" 
            placeholder={t("Nhập mã giảm giá...", "Enter discount code...")} 
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase())}
          />
          <button 
            type="button" 
            className="vc-apply-inline-btn" 
            onClick={handleManualApply}
          >
            {t("Áp dụng", "Apply")}
          </button>
        </div>

        {notice && (
          <div className={`vc-notice vc-notice-${notice.kind}`}>
            {notice.text}
          </div>
        )}

        {isLoading ? (
          <div className="vc-status">{t("Đang tải voucher...", "Loading vouchers...")}</div>
        ) : activeVouchers.length === 0 ? (
          <div className="vc-status">{t("Hiện chưa có mã giảm giá khả dụng.", "No discount codes are available right now.")}</div>
        ) : !hasServices ? (
          <div className="vc-status">
            {t("Vui lòng chọn dịch vụ để xem mã giảm giá phù hợp.", "Please select a service to see eligible discount codes.")}
          </div>
        ) : (
          <div className="vc-list">
            {eligibleVouchers.map((v) => {
              const isActive = selectedVoucher?.id === v.id;
              return (
                <div
                  key={v.id}
                  className={`vc-item${isActive ? " vc-item-active" : ""}`}
                >
                  <div className="vc-item-body">
                    <div className="vc-item-row">
                      <span className="vc-code">{v.code}</span>
                      <span className="vc-name">{v.name}</span>
                    </div>
                    <p className="vc-desc">{describeVoucher(v)}</p>
                  </div>
                  <button
                    type="button"
                    className={`vc-apply-inline-btn${isActive ? " is-active" : ""}`}
                    onClick={() => handleApply(v)}
                  >
                    {isActive ? t("Bỏ áp dụng", "Remove") : t("Áp dụng", "Apply")}
                  </button>
                </div>
              );
            })}
            {showAllLocked.map((v) => {
              const missing = v.minOrderAmount - totalAmount;
              return (
                <div key={v.id} className="vc-item vc-item-locked">
                  <div className="vc-item-body">
                    <div className="vc-item-row">
                      <span className="vc-code">{v.code}</span>
                      <span className="vc-name">{v.name}</span>
                      <span className="vc-lock-tag">{t("Chưa đủ điều kiện", "Not eligible yet")}</span>
                    </div>
                    <p className="vc-desc">{describeVoucher(v)}</p>
                    <p className="vc-locked-hint">
                      {t(`Thêm ${formatVND(missing)} để mở mã này`, `Add ${formatVND(missing)} to unlock this code`)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
