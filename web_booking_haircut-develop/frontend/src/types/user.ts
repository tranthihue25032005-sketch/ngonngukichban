export interface IUser {
  id: number;
  email: string;
  password: string;
  full_name?: string; // Khả năng vẫn dùng ở 1 số UI cũ nếu chưa sửa hết
  fullName: string;
  phone: string;
  role: "customer" | "barber" | "receptionist" | "admin" | "CUSTOMER" | "BARBER" | "RECEPTIONIST" | "ADMIN" | string;
  status: "ACTIVE" | "INACTIVE" | "BLOCKED" | string;
  avatarUrl?: string; // Thêm avatarUrl (trả về từ BE)
  avatar?: string;
  dob?: string;
  gender?: "male" | "female" | "other" | string;
  date_of_birth?: string; // Giữ lại dự phòng
  dateOfBirth?: string; // Mới
  createdAt?: string; // Mới
  updatedAt?: string; // Mới
  created_at?: string;
  updated_at?: string;
}

export interface UserFormValues {
  fullName: string;
  full_name?: string;
  email: string;
  phone: string;
  role: "customer" | "barber" | "receptionist" | "admin" | "CUSTOMER" | "BARBER" | "RECEPTIONIST" | "ADMIN" | string;
  status: "ACTIVE" | "INACTIVE" | "BLOCKED" | string;
  gender?: string;
  dateOfBirth?: string;
  date_of_birth?: string;
}