import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { EMAIL_REGEX } from "../../lib/constants";
import type { LoginFormValues } from "../../types/auth";
import { useAdminLogin } from "../../hooks/useAuth";
import { useLanguage } from "../../contexts/LanguageContext";
import LanguageSwitcher from "../../components/customer/LanguageSwitcher";
import "../../assets/staff-login.css";

export default function AdminLoginPage() {
    const { t } = useLanguage();
    const { register, handleSubmit, setError, formState: { errors } } = useForm<LoginFormValues>({
        defaultValues: { identifier: "", password: "" },
    });
    const loginMutation = useAdminLogin();
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const onSubmit = (data: LoginFormValues) => {
        loginMutation.mutate(data, {
            onError: (error: any) => {
                if (error.message === "Email hoặc số điện thoại không đúng.") {
                    setError("identifier", { type: "server", message: t("Email không đúng.", "Incorrect email.") });
                } else if (error.message === "Mật khẩu không đúng.") {
                    setError("password", { type: "server", message: t("Mật khẩu không đúng.", "Incorrect password.") });
                }
            }
        });
    };

    return (
        <div className="vf-staff-login">
            <div className="vf-staff-lang">
                <LanguageSwitcher />
            </div>

            <div className="vf-staff-shell">
                {/* Cột thương hiệu */}
                <aside className="vf-staff-aside">
                    <div className="vf-staff-brand">
                        <span className="vf-staff-crest">
                            <i className="ti-cut" />
                        </span>
                        <div>
                            <strong>VINTAGE FADE</strong>
                            <span>BARBER SHOP</span>
                        </div>
                    </div>

                    <div>
                        <h2>
                            {t("Cổng quản lý", "Management")}
                            <br />
                            <em>{t("nội bộ tiệm", "portal")}</em>
                        </h2>
                        <p>
                            {t(
                                "Dành riêng cho đội ngũ Vintage Fade: quản lý lịch hẹn, doanh thu, khách hàng và lịch làm việc trong một nơi duy nhất.",
                                "Exclusively for the Vintage Fade team: manage bookings, revenue, customers and schedules in one place."
                            )}
                        </p>
                    </div>

                    <div className="vf-staff-roles">
                        <div className="vf-staff-role">
                            <i className="ti-dashboard" />
                            <div>
                                <b>{t("Quản trị viên", "Administrator")}</b>
                                <small>{t("Toàn quyền quản lý hệ thống", "Full system management")}</small>
                            </div>
                        </div>
                        <div className="vf-staff-role">
                            <i className="ti-cut" />
                            <div>
                                <b>{t("Thợ cắt tóc", "Barber")}</b>
                                <small>{t("Lịch làm việc, thu nhập, đánh giá", "Schedule, income and reviews")}</small>
                            </div>
                        </div>
                        <div className="vf-staff-role">
                            <i className="ti-headphone-alt" />
                            <div>
                                <b>{t("Lễ tân", "Receptionist")}</b>
                                <small>{t("Đặt lịch, thanh toán, hỗ trợ khách", "Bookings, payments and customer support")}</small>
                            </div>
                        </div>
                    </div>
                </aside>

                {/* Form đăng nhập */}
                <div className="vf-staff-card">
                    <span className="vf-staff-badge">
                        <i className="ti-lock" />
                        {t("Khu vực nhân viên", "Staff area")}
                    </span>
                    <h1 className="vf-staff-title">{t("Đăng nhập", "Sign In")}</h1>
                    <p className="vf-staff-sub">
                        {t("Chào mừng bạn quay trở lại Vintage Fade Barber", "Welcome back to Vintage Fade Barber")}
                    </p>

                    <form onSubmit={handleSubmit(onSubmit)} noValidate>
                        <div className="vf-staff-field">
                            <label htmlFor="identifier">Email</label>
                            <div className={`vf-staff-input${errors.identifier ? " has-error" : ""}`}>
                                <i className="ti-email lead" />
                                <input
                                    type="text"
                                    id="identifier"
                                    autoComplete="username"
                                    placeholder="admin@gmail.com"
                                    {...register("identifier", {
                                        required: t("Vui lòng nhập email", "Please enter your email"),
                                        pattern: {
                                            value: EMAIL_REGEX,
                                            message: t("Email không đúng định dạng", "Invalid email format"),
                                        }
                                    })}
                                />
                            </div>
                            {errors.identifier && <div className="vf-staff-error">{errors.identifier.message}</div>}
                        </div>

                        <div className="vf-staff-field">
                            <label htmlFor="password">{t("Mật khẩu", "Password")}</label>
                            <div className={`vf-staff-input${errors.password ? " has-error" : ""}`}>
                                <i className="ti-key lead" />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    autoComplete="current-password"
                                    placeholder={t("Nhập mật khẩu", "Enter password")}
                                    style={{ paddingRight: 52 }}
                                    {...register("password", {
                                        required: t("Vui lòng nhập mật khẩu", "Please enter your password"),
                                        minLength: {
                                            value: 6,
                                            message: t("Mật khẩu phải có tối thiểu 6 ký tự", "Password must be at least 6 characters"),
                                        },
                                    })}
                                />
                                <button
                                    type="button"
                                    className="toggle"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? t("Ẩn mật khẩu", "Hide password") : t("Hiện mật khẩu", "Show password")}
                                >
                                    <i className={showPassword ? "ti-na" : "ti-eye"} />
                                </button>
                            </div>
                            {errors.password && <div className="vf-staff-error">{errors.password.message}</div>}
                        </div>

                        <button type="submit" disabled={loginMutation.isPending} className="vf-staff-submit">
                            {loginMutation.isPending && (
                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                            )}
                            {loginMutation.isPending ? t("Đang xử lý...", "Processing...") : t("Đăng nhập", "Sign In")}
                        </button>
                    </form>

                    <p className="vf-staff-back">
                        <Link to="/login">{t("← Quay lại đăng nhập khách hàng", "← Back to customer login")}</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
