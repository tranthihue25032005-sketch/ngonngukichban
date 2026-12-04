import { useBooking } from "../../../contexts/useBooking";
import { validateCustomerInfo } from "../../../lib/helper";
import { useLanguage } from "../../../contexts/LanguageContext";

interface CustomerInfoCardProps {
  title?: string;
}

export default function CustomerInfoCard({
  title,
}: CustomerInfoCardProps) {
  const { t } = useLanguage();
  const resolvedTitle = title ?? t("Thông tin khách hàng", "Customer information");
  const { customer, setCustomer } = useBooking();
  const v = validateCustomerInfo(customer);
  // Dịch các thông báo lỗi validate từ helper
  const errMap: Record<string, string> = {
    "Vui lòng nhập họ tên": t("Vui lòng nhập họ tên", "Please enter your full name"),
    "Vui lòng nhập số điện thoại": t("Vui lòng nhập số điện thoại", "Please enter your phone number"),
    "Số điện thoại phải có 10 số, bắt đầu bằng 0": t("Số điện thoại phải có 10 số, bắt đầu bằng 0", "Phone number must have 10 digits and start with 0"),
    "Vui lòng nhập email": t("Vui lòng nhập email", "Please enter your email"),
    "Email không đúng định dạng": t("Email không đúng định dạng", "Invalid email format"),
  };
  const trErr = (msg: string) => errMap[msg] ?? msg;

  const updateField =
    (field: "fullName" | "phone" | "email") =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setCustomer({ ...customer, [field]: e.target.value });

  return (
    <>

      <div className="ci-card">
        <div className="ci-header">
          <span className="ci-bar" />
          <h2 className="ci-title">{resolvedTitle}</h2>
        </div>
        <p className="ci-hint">
          {t("Thông tin lấy từ tài khoản của bạn. Bạn có thể chỉnh sửa cho phù hợp với lịch hẹn này.", "Your details are pulled from your account. Feel free to edit them for this appointment.")}
        </p>
        <div className="ci-grid">
          <FormField
            label={t("Họ tên", "Full name")}
            type="text"
            placeholder={t("Nhập họ và tên", "Enter your full name")}
            required
            value={customer.fullName}
            onChange={updateField("fullName")}
            error={trErr(v.nameError)}
          />
          <FormField
            label={t("Số điện thoại", "Phone number")}
            type="tel"
            placeholder="0xxx xxx xxx"
            required
            value={customer.phone}
            onChange={updateField("phone")}
            error={trErr(v.phoneError)}
          />
          <div className="ci-field-full">
            <FormField
              label="Email"
              type="email"
              placeholder="email@example.com"
              value={customer.email}
              onChange={updateField("email")}
              error={trErr(v.emailError)}
            />
          </div>
        </div>
      </div>
    </>
  );
}

interface FormFieldProps {
  label: string;
  type: string;
  placeholder: string;
  required?: boolean;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
}

function FormField({
  label,
  type,
  placeholder,
  required,
  value,
  onChange,
  error,
}: FormFieldProps) {
  return (
    <div>
      <label className="ci-label">
        {label}
        {required && <span className="ci-req"> *</span>}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        className={`ci-input${error ? " ci-input--error" : ""}`}
        value={value}
        onChange={onChange}
      />
      {error && <p className="ci-err">{error}</p>}
    </div>
  );
}