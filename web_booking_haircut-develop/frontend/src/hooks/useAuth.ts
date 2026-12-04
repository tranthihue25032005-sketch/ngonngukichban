import { useMutation } from "@tanstack/react-query";
import { App } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { login as loginApi, register as registerApi } from "../services/auth.service";
import { useAuth } from "../contexts/AuthContext";
import {
    USER_ROLE_CUSTOMER,
    USER_STATUS_ACTIVE,
    USER_ROLE_ADMIN,
    USER_ROLE_BARBER,
    USER_ROLE_RECEPTIONIST,
    EMAIL_REGEX,
    PHONE_REGEX,
} from "../lib/constants";
import { tl } from "../contexts/LanguageContext";
import type { IUser } from "../types/user";
import type { LoginFormValues, RegisterPayload } from "../types/auth";

const STAFF_ROLES: string[] = [USER_ROLE_ADMIN, USER_ROLE_BARBER, USER_ROLE_RECEPTIONIST];

const ROLE_ROUTES: Record<string, string> = {
    customer: "/",
    barber: "/barber",
    receptionist: "/receptionist",
    admin: "/admin",
    CUSTOMER: "/",
    BARBER: "/barber",
    RECEPTIONIST: "/receptionist",
    ADMIN: "/admin",
};

// đăng nhập customer
export const useLogin = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login: saveUser } = useAuth();
    const { message } = App.useApp();

    return useMutation<{ user: IUser; accessToken: string }, { message?: string }, LoginFormValues>({
        mutationFn: ({ identifier, password }) => {
            const isEmail = EMAIL_REGEX.test(identifier);
            const isPhone = PHONE_REGEX.test(identifier);

            if (!isEmail && !isPhone) {
                return Promise.reject(new Error(tl("Email hoặc số điện thoại không đúng định dạng", "Invalid email or phone number format")));
            }

            return loginApi({ emailOrPhone: identifier, password }).then((res) => {
                if (STAFF_ROLES.includes(res.user.role as typeof STAFF_ROLES[number])) {
                    throw new Error(tl("Bạn không có quyền đăng nhập tại đây, các QTV chỉ được đăng nhập ở trang QTV.", "You don't have permission to sign in here. Staff accounts can only sign in on the staff portal."));
                }
                return res;
            }).catch(err => {
                let msg = err?.response?.data?.message || err?.response?.data || err.message;
                if (typeof msg === 'string') {
                    if (msg === "Incorrect password") msg = tl("Mật khẩu không chính xác", "Incorrect password");
                    if (msg === "Cannot find user") msg = tl("Tài khoản không tồn tại", "Account does not exist");
                    if (msg === "Email and password are required") msg = tl("Vui lòng nhập đầy đủ thông tin", "Please fill in all required fields");
                    if (msg === "Email format is invalid") msg = tl("Định dạng email không hợp lệ", "Invalid email format");
                }
                throw new Error(msg);
            });
        },

        onSuccess: (data) => {
            saveUser(data.user, data.accessToken);
            message.success(tl("Đăng nhập thành công", "Signed in successfully"));
            const from = (location.state as { from?: string } | null)?.from;
            navigate(from || ROLE_ROUTES[data.user.role] || "/");
        },

        onError: (error) => {
            message.error(error?.message || tl("Đăng nhập thất bại, vui lòng thử lại", "Sign-in failed. Please try again."));
        },
    });
};

// đăng nhập admin
export const useAdminLogin = () => {
    const navigate = useNavigate();
    const { login: saveUser } = useAuth();
    const { message } = App.useApp();

    return useMutation<{ user: IUser; accessToken: string }, { message?: string }, LoginFormValues>({
        mutationFn: ({ identifier, password }) => {
            const isEmail = EMAIL_REGEX.test(identifier);

            if (!isEmail) {
                return Promise.reject(new Error(tl("Email không đúng định dạng", "Invalid email format")));
            }

            return loginApi({ emailOrPhone: identifier, password }).then((res) => {
                 if (!STAFF_ROLES.includes(res.user.role as typeof STAFF_ROLES[number]))
                    throw new Error(tl("Bạn không có quyền truy cập trang quản trị", "You don't have permission to access the admin area"));
                return res;
            }).catch(err => {
                let msg = err?.response?.data?.message || err?.response?.data || err.message;
                if (typeof msg === 'string') {
                    if (msg === "Incorrect password") msg = tl("Mật khẩu không chính xác", "Incorrect password");
                    if (msg === "Cannot find user") msg = tl("Tài khoản không tồn tại", "Account does not exist");
                    if (msg === "Email and password are required") msg = tl("Vui lòng nhập đầy đủ thông tin", "Please fill in all required fields");
                    if (msg === "Email format is invalid") msg = tl("Định dạng email không hợp lệ", "Invalid email format");
                    if (msg === "Email hoặc số điện thoại không đúng.") msg = tl("Email không đúng.", "Incorrect email.");
                }
                throw new Error(msg);
            });
        },

        onSuccess: (data) => {
            const user = data.user;
            saveUser(user, data.accessToken);
            message.success(tl("Đăng nhập thành công", "Signed in successfully"));
           const targetPath =
                user.role === USER_ROLE_BARBER
                    ? "/barber"
                    : user.role === USER_ROLE_RECEPTIONIST
                        ? "/receptionist"
                        : "/admin";
            navigate(targetPath);
        },

        onError: (error) => {
            message.error(error?.message || tl("Đăng nhập thất bại, vui lòng thử lại", "Sign-in failed. Please try again."));
        },
    });
};

// đăng kí customer
export const useRegister = () => {
    const navigate = useNavigate();
    const { message } = App.useApp();

    return useMutation<IUser, Error, RegisterPayload>({
        mutationFn: async (payload) => {
            try {
                const res = await registerApi({ 
                    email: payload.email,
                    phone: payload.phone,
                    password: payload.password,
                    fullName: payload.full_name || payload.fullName || "Khách hàng"
                });
                return res.user;
            } catch (err: any) {
                const status = err?.response?.status;
                const serverMsg: string = err?.response?.data?.message || err?.response?.data || "";

                if (status === 400) {
                    if (/email/i.test(serverMsg)) {
                        throw new Error(tl("Email đã được sử dụng", "This email is already in use"));
                    }
                    if (/phone/i.test(serverMsg)) {
                        throw new Error(tl("Số điện thoại đã được sử dụng", "This phone number is already in use"));
                    }
                    throw new Error(tl("Thông tin đăng ký không hợp lệ hoặc đã tồn tại", "Registration details are invalid or already exist"));
                }

                throw err;
            }
        },

        onSuccess: () => {
            message.success(tl("Đăng ký thành công!", "Registration successful!"));
            navigate("/login");
        },

        onError: (error) => {
            message.error(error?.message || tl("Đăng ký thất bại, vui lòng thử lại", "Registration failed. Please try again."));
        },
    });
};
