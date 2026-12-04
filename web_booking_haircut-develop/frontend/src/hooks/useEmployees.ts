import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import * as employeeService from "../services/employee.service";
import type { IEmployeePayload } from "../types/employee.type";
import { EMPLOYEE_POSITION_BARBER } from "../lib/constants";
import { tl } from "../contexts/LanguageContext";

export const useEmployees = () => {
  return useQuery({
    queryKey: ["employees"],
    queryFn: employeeService.getEmployees,
    staleTime: 1000 * 60 * 5,
  });
};

export const useCreateEmployee = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (data: IEmployeePayload) => employeeService.createEmployee(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      message.success(tl("Thêm nhân viên thành công!", "Employee added successfully!"));
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useUpdateEmployee = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: IEmployeePayload }) => employeeService.updateEmployee(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      message.success(tl("Cập nhật thông tin thành công!", "Information updated successfully!"));
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useUpdateEmployeeAccountStatus = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => employeeService.updateEmployeeAccountStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      message.success(variables.status === "ACTIVE" ? tl("Mở khóa tài khoản thành công!", "Account unlocked successfully!") : tl("Đã khóa tài khoản nhân viên!", "Employee account locked!"));
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useResetPasswordEmployee = () => {
  const queryClient = useQueryClient();
  const { message, modal } = App.useApp();

  return useMutation({
    mutationFn: (id: number) => employeeService.resetEmployeePassword(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      modal.success({
        title: tl('Cấp lại mật khẩu thành công', "Password reset successfully"),
        content: tl(`Mật khẩu mới đã được gửi tới email của nhân viên.`, "The new password has been sent to the employee's email."),
      });
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || tl("Có lỗi xảy ra, vui lòng thử lại!", "Something went wrong. Please try again!"));
    },
  });
};

export const useBarbers = () => {
  const query = useEmployees();
  return {
    ...query,
    data: (query.data || []).filter(e => e.position === EMPLOYEE_POSITION_BARBER)
  };
};