import axiosClient from "../api/axiosClient";
import type { IUser } from "../types/user";

export const login = async (data: { emailOrPhone: string; password: string }): Promise<{ user: IUser; accessToken: string }> => {
    const res = await axiosClient.post("/auth/login", data);
    
    // Đảm bảo tương thích ngược: gắn thêm full_name nếu các component cũ còn dùng
    const user = res.data.data.user;
    if (user && user.fullName) {
        user.full_name = user.fullName;
    }

    return res.data.data;
};

export type RegisterRequest = {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
};

export const register = async (data: RegisterRequest): Promise<{ user: IUser }> => {
    const res = await axiosClient.post("/auth/register", data);
    
    // Đảm bảo tương thích ngược
    const user = res.data.user;
    if (user && user.fullName) {
        user.full_name = user.fullName;
    }

    return res.data;
};

export const checkEmailExists = async (email: string): Promise<boolean> => {
    if (!email) return false;
    try {
        const res = await axiosClient.get(`/auth/check-exists?email=${encodeURIComponent(email)}`);
        return res.data.exists && res.data.field === 'email';
    } catch {
        return false;
    }
};

export const checkPhoneExists = async (phone: string): Promise<boolean> => {
    if (!phone) return false;
    try {
        const res = await axiosClient.get(`/auth/check-exists?phone=${encodeURIComponent(phone)}`);
        return res.data.exists && res.data.field === 'phone';
    } catch {
        return false;
    }
};

export const updateProfile = async (_userId: number, payload: { fullName: string; phone: string; avatarUrl?: string; dateOfBirth?: string; gender?: string; description?: string }): Promise<IUser> => {
    const res = await axiosClient.put("/auth/profile", payload);
    return res.data;
};

export const changePassword = async (_userId: number, oldPassword: string, newPassword: string): Promise<void> => {
    await axiosClient.put("/auth/change-password", { oldPassword, newPassword });
};
