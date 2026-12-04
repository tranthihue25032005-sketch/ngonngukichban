import axios from "axios";

const axiosClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
    headers: {
        "Content-Type": "application/json",
    },
});

// Thêm Request Interceptor: đính kèm token
axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Thêm Response Interceptor: xử lý 401 Global
axiosClient.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        // Bắt lỗi 401 (Hết hạn token hoặc không có quyền)
        if (error.response && error.response.status === 401) {
            // Kiểm tra xem có đang ở trang login không
            const isLoginPage = window.location.pathname === "/login" || window.location.pathname === "/admin/login";
            // Kiểm tra xem API có phải là API đăng nhập không
            const isLoginApi = error.config?.url?.includes("/auth/login");

            // Chỉ xóa token và redirect nếu không phải đang đăng nhập
            if (!isLoginPage && !isLoginApi) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.href = "/login";
            }
        }
        return Promise.reject(error);
    }
);

export default axiosClient;
