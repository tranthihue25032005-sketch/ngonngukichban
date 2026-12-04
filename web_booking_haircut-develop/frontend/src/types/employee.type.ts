export interface IEmployee {
  id: number;
  userId: number;
  user_id?: number;
  employeeCode: string;
  position: string;
  hireDate: string;
  salary: number;
  status: string;
  accountStatus: string;

  // Từ bảng users
  email: string;
  fullName: string;
  full_name?: string;
  name?: string;
  phone: string;
  avatar?: string;
  gender?: string;
  dateOfBirth?: string;

  // Từ bảng barbers (tuỳ chọn nếu position = BARBER)
  barberId?: number;
  level?: string;
  description?: string;
  averageRating?: string;
  average_rating?: string | number;
  totalReviews?: number;
}

export interface IEmployeePayload {
  // Bảng employees
  employeeCode: string;
  position: string;
  hireDate: string;
  salary: number;
  status: string;

  // Bảng users
  email: string;
  fullName: string;
  phone: string;
  password?: string;
  gender?: string;
  dateOfBirth?: string;

  // Bảng barbers
  level?: string;
  description?: string;
}
