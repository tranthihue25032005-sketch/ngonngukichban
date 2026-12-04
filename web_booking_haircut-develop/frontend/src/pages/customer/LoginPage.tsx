import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useEffect, useRef, useState } from "react";
import { message } from "antd";
import type { LoginFormValues } from "../../types/auth";
import { useLogin } from "../../hooks/useAuth";
import { EMAIL_REGEX, PHONE_REGEX } from "../../lib/constants";
import { useLanguage } from "../../contexts/LanguageContext";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import AuthAside from "../../components/customer/AuthAside";
import "../../assets/account-theme.css";

export default function LoginPage() {
    const { t } = useLanguage();
    const { register, handleSubmit, setError, formState: { errors } } = useForm<LoginFormValues>({
        mode: "onBlur",
        defaultValues: { identifier: "", password: "" },
    });
    const loginMutation = useLogin();
    const location = useLocation();
    const shownMessageRef = useRef(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        if (location.state?.message && !shownMessageRef.current) {
            message.warning(location.state.message);
            shownMessageRef.current = true;
            window.history.replaceState({}, document.title);
        }
    }, [location]);

    const onSubmit = (data: LoginFormValues) => {
        loginMutation.mutate(data, {
            onError: (error: any) => {
                if (error.message === "Email hoặc số điện thoại không đúng.") {
                    setError("identifier", { type: "server", message: error.message });
                } else if (error.message === "Mật khẩu không đúng.") {
                    setError("password", { type: "server", message: error.message });
                }
            }
        });
    };

    return (
        <div className="vf-subpage-root vf-account-page">
            <Atelier3DScene variant="contact" />

            <div className="vf-subpage-content" style={{ padding: "132px 16px 0" }}>
                <div className="vf-auth-shell">
                    <AuthAside mode="login" />

                    <div className="vf-auth-card">
                        <h1 className="vf-auth-title">{t("Đăng nhập", "Sign In")}</h1>
                        <p className="vf-auth-sub">
                            {t("Chào mừng bạn quay trở lại Vintage Fade Barber", "Welcome back to Vintage Fade Barber")}
                        </p>

                        <form onSubmit={handleSubmit(onSubmit)} noValidate>
                            {/* Email hoặc số điện thoại */}
                            <div className="vf-auth-field">
                                <label htmlFor="identifier">{t("Email hoặc số điện thoại", "Email or phone number")}</label>
                                <div className={`vf-auth-input${errors.identifier ? " has-error" : ""}`}>
                                    <i className="ti-user lead" />
                                    <input
                                        type="text"
                                        id="identifier"
                                        autoComplete="username"
                                        placeholder={t("example@gmail.com hoặc 0123456789", "example@gmail.com or 0123456789")}
                                        {...register("identifier", {
                                            required: t("Vui lòng nhập email hoặc số điện thoại", "Please enter your email or phone number"),
                                            validate: (value: string) => {
                                                if (/^\d/.test(value)) {
                                                    return PHONE_REGEX.test(value) || t("Số điện thoại không đúng định dạng", "Phone number format is invalid");
                                                }
                                                return EMAIL_REGEX.test(value) || t("Email không đúng định dạng", "Email format is invalid");
                                            },
                                        })}
                                    />
                                </div>
                                {errors.identifier && <div className="vf-auth-error">{errors.identifier.message}</div>}
                            </div>

                            {/* Mật khẩu */}
                            <div className="vf-auth-field">
                                <label htmlFor="password">{t("Mật khẩu", "Password")}</label>
                                <div className={`vf-auth-input${errors.password ? " has-error" : ""}`}>
                                    <i className="ti-lock lead" />
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        id="password"
                                        autoComplete="current-password"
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

                            <button type="submit" disabled={loginMutation.isPending} className="vf-auth-submit">
                                {loginMutation.isPending && (
                                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                                )}
                                {loginMutation.isPending ? t("Đang xử lý...", "Processing...") : t("Đăng nhập", "Sign In")}
                            </button>
                        </form>

                        <p className="vf-auth-switch">
                            {t("Chưa có tài khoản?", "Don't have an account?")}
                            <Link to="/register">{t("Đăng ký", "Sign Up")}</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
