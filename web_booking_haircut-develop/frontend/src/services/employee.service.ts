import axiosClient from "../api/axiosClient";
import type { IEmployee, IEmployeePayload } from "../types/employee.type";

export const getEmployees = async (): Promise<IEmployee[]> => {
  const res = await axiosClient.get("/employees", { params: { limit: 1000 } });
  const employees = res.data?.data?.employees || [];
  
  return employees.map((emp: any) => {
    const u = emp.user || {};
    const b = emp.barber || {};
    return {
      id: emp.id,
      userId: emp.userId,
      employeeCode: emp.employeeCode,
      position: emp.position,
      hireDate: emp.hireDate,
      salary: emp.salary,
      status: emp.status,
      accountStatus: u.status,
      
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      avatar: u.avatarUrl || u.avatar,
      gender: u.gender,
      dateOfBirth: u.dateOfBirth,

      barberId: b.id,
      level: b.level,
      description: b.description,
      averageRating: b.averageRating,
      totalReviews: b.totalReviews,
    };
  });
};

export const createEmployee = async (data: IEmployeePayload): Promise<IEmployee> => {
  const payload = {
    employeeCode: data.employeeCode,
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    position: data.position,
    workingStatus: data.status || "ACTIVE", 
    hireDate: data.hireDate,
    salary: data.salary,
    level: data.level,
    description: data.description,
    password: data.password,
    gender: data.gender,
    dateOfBirth: data.dateOfBirth
  };

  const res = await axiosClient.post("/employees", payload);
  return res.data?.data;
};

export const updateEmployee = async (id: number, data: Partial<IEmployeePayload>): Promise<IEmployee> => {
  const payload = {
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    position: data.position,
    workingStatus: data.status,
    hireDate: data.hireDate,
    salary: data.salary,
    level: data.level,
    description: data.description,
    gender: data.gender,
    dateOfBirth: data.dateOfBirth
  };

  const res = await axiosClient.put(`/employees/${id}`, payload);
  return res.data?.data;
};

export const deleteEmployee = async (id: number): Promise<void> => {
  await axiosClient.patch(`/employees/${id}/status`, { status: "INACTIVE" });
};

export const updateEmployeeAccountStatus = async (id: number, status: string): Promise<void> => {
  await axiosClient.patch(`/employees/${id}/account-status`, { status });
};

export const resetEmployeePassword = async (id: number): Promise<void> => {
  await axiosClient.post(`/employees/${id}/reset-password`);
};