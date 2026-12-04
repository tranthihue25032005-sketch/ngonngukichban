import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { EMAIL_REGEX, PHONE_REGEX } from "../../lib/constants";
import type { RegisterFormValues, RegisterPayload } from "../../types/auth";
import { useRegister } from "../../hooks/useAuth";
import { useCheckUserExists } from "../../hooks/useCheckUserExists";
import { useLanguage } from "../../contexts/LanguageContext";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import AuthAside from "../../components/customer/AuthAside";
import "../../assets/account-theme.css";

export default function RegisterPage() {
    const { t } = useLanguage();
    const { register, handleSubmit, control, formState: { errors } } = useForm<RegisterFormValues>({
        mode: "onBlur",
        defaultValues: { full_name: "", email: "", phone: "", password: "", confirmPassword: "" },
    });
    const passwordValue = useWatch({ control, name: "password" });
    const registerMutation = useRegister();
    const { checkEmail, checkPhone } = useCheckUserExists();
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const onSubmit = (data: RegisterPayload) => {
        registerMutation.mutate(data);
    };

    return (
        <div className="vf-subpage-root vf-account-page">
            <Atelier3DScene variant="contact" />

            <div className="vf-subpage-content" style={{ padding: "132px 16px 0" }}>
                <div className="vf-auth-shell">
                    <AuthAside mode="register" />

                    <div className="vf-auth-card">
                        <h1 className="vf-auth-title">{t("Đăng ký", "Sign Up")}</h1>
                        <p className="vf-auth-sub">
                            {t("Tạo tài khoản để đặt lịch nhanh chóng", "Create an account to book appointments in seconds")}
                        </p>

                        <form onSubmit={handleSubmit(onSubmit)} noValidate>
                            {/* Họ và tên */}
                            <div className="vf-auth-field">
                                <label htmlFor="full_name">{t("Họ và tên", "Full name")}</label>
                                <div className={`vf-auth-input${errors.full_name ? " has-error" : ""}`}>
                                    <i className="ti-user lead" />
                                    <input
                                        id="full_name"
                                        type="text"
                                        autoComplete="name"
                                        placeholder={t("Nhập họ và tên", "Enter your full name")}
                                        {...register("full_name", {
                                            required: t("Vui lòng nhập họ tên", "Please enter your full name"),
                                        })}
                                    />
                                </div>
                                {errors.full_name && <div className="vf-auth-error">{errors.full_name.message}</div>}
                            </div>

                            <div className="vf-auth-row">
                                {/* Email */}
                                <div className="vf-auth-field">
                                    <label htmlFor="email">Email</label>
                                    <div className={`vf-auth-input${errors.email ? " has-error" : ""}`}>
                                        <i className="ti-email lead" />
                                        <input
                                            id="email"
                                            type="email"
                                            autoComplete="email"
                                            placeholder="example@gmail.com"
                                            {...register("email", {
                                                required: t("Vui lòng nhập email", "Please enter your email"),
                                                pattern: {
                                                    value: EMAIL_REGEX,
                                                    message: t("Email không hợp lệ", "Please enter a valid email address"),
                                                },
                                                validate: checkEmail,
                                            })}
                                        />
                                    </div>
                                    {errors.email && <div className="vf-auth-error">{errors.email.message}</div>}
                                </div>

                                {/* Số điện thoại */}
                                <div className="vf-auth-field">
                                    <label htmlFor="phone">{t("Số điện thoại", "Phone number")}</label>
                                    <div className={`vf-auth-input${errors.phone ? " has-error" : ""}`}>
                                        <i className="ti-mobile lead" />
                                        <input
                                            id="phone"
                                            type="text"
                                            autoComplete="tel"
                                            placeholder="0123456789"
                                            {...register("phone", {
                                                required: t("Vui lòng nhập số điện thoại", "Please enter your phone number"),
                                                pattern: {
                                                    value: PHONE_REGEX,
                                                    message: t("Số điện thoại không hợp lệ", "Please enter a valid phone number"),
                                                },
                                                validate: checkPhone,
                                            })}
                                        />
                                    </div>
                                    {errors.phone && <div className="vf-auth-error">{errors.phone.message}</div>}
                                </div>
                            </div>

                            <div className="vf-auth-row">
                                {/* Mật khẩu */}
                                <div className="vf-auth-field">
                                    <label htmlFor="password">{t("Mật khẩu", "Password")}</label>
                                    <div className={`vf-auth-input${errors.password ? " has-error" : ""}`}>
                                        <i className="ti-lock lead" />
                                        <input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            placeholder={t("Nhập mật khẩu", "Enter your password")}
                                            style={{ paddingRight: 50 }}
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
                                    {errors.password && <div className="vf-auth-error">{errors.password.message}</div>}
                                </div>

                                {/* Xác nhận mật khẩu */}
                                <div className="vf-auth-field">
                                    <label htmlFor="confirmPassword">{t("Xác nhận mật khẩu", "Confirm password")}</label>
                                    <div className={`vf-auth-input${errors.confirmPassword ? " has-error" : ""}`}>
                                        <i className="ti-shield lead" />
                                        <input
                                            id="confirmPassword"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            placeholder={t("Nhập lại mật khẩu", "Re-enter your password")}
                                            {...register("confirmPassword", {
                                                required: t("Vui lòng nhập lại mật khẩu", "Please re-enter your password"),
                                                validate: (value) =>
                                                    value === passwordValue ||
                                                    t("Mật khẩu xác nhận không khớp", "Passwords do not match"),
                                            })}
                                        />
                                    </div>
                                    {errors.confirmPassword && <div className="vf-auth-error">{errors.confirmPassword.message}</div>}
                                </div>
                            </div>

                            <button type="submit" disabled={registerMutation.isPending} className="vf-auth-submit">
                                {registerMutation.isPending && (
                                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                                )}
                                {registerMutation.isPending ? t("Đang xử lý...", "Processing...") : t("Đăng ký", "Sign Up")}
                            </button>
                        </form>

                        <p className="vf-auth-switch">
                            {t("Đã có tài khoản?", "Already have an account?")}
                            <Link to="/login">{t("Đăng nhập", "Sign In")}</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
