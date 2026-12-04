import { asyncHandler } from "../../lib/asyncHandler.js";
import { generateRandomPassword, hashPassword } from "../../lib/password.js";
import { sendResetPasswordEmail } from "../mail/mail.service.js";
import { findAllEmployees, findEmployeeById, createEmployeeTransaction, updateEmployeeTransaction, updateEmployeeAccountStatus, updateEmployeePassword } from "./employee.repository.js";
import { checkEmailPhoneExist } from "../user/user.repository.js";

export const getEmployees = asyncHandler(async (req, res) => {
  const { search, position, accountStatus, workingStatus, page, limit, sortBy, sortOrder } = req.query;

  const result = await findAllEmployees({ search, position, accountStatus, workingStatus, page, limit, sortBy, sortOrder });

  return res.status(200).json({ success: true, data: result });
});

export const getPublicBarbers = asyncHandler(async (req, res) => {
  const result = await findAllEmployees({ 
    position: 'BARBER', 
    workingStatus: 'ACTIVE', 
    accountStatus: 'ACTIVE', 
    page: 1, 
    limit: 100 
  });

  return res.status(200).json({ success: true, data: result.employees });
});

export const getEmployeeById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const employee = await findEmployeeById(id);

  if (!employee) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy nhân viên này trên hệ thống.",
    });
  }

  return res.status(200).json({ success: true, data: employee });
});

export const createEmployeeApi = asyncHandler(async (req, res) => {
  const { employeeCode, fullName, email, phone, position, workingStatus, hireDate, salary, level, description, password, gender, dateOfBirth } = req.body;

  const check = await checkEmailPhoneExist(email, phone);
  if (check.exists) {
    return res.status(409).json({
      success: false,
      message: check.field === 'email' ? "Email đã tồn tại trong hệ thống." : "Số điện thoại đã tồn tại trong hệ thống.",
    });
  }

  const passwordHash = await hashPassword(password);

  const newEmployee = await createEmployeeTransaction({
    employeeCode,
    fullName,
    email,
    phone,
    position,
    workingStatus,
    hireDate,
    salary,
    level,
    description,
    passwordHash,
    gender,
    dateOfBirth
  });

  return res.status(201).json({
    success: true,
    message: "Tạo nhân viên mới thành công.",
    data: newEmployee,
  });
});

export const updateEmployeeApi = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { fullName, email, phone, position, workingStatus, hireDate, salary, level, description, gender, dateOfBirth } = req.body;

  const existingEmployee = await findEmployeeById(id);
  if (!existingEmployee) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy nhân viên này trên hệ thống.",
    });
  }

  if (email || phone) {
    const check = await checkEmailPhoneExist(email, phone, existingEmployee.userId);
    if (check.exists) {
      return res.status(409).json({
        success: false,
        message: check.field === 'email' ? "Email đã được sử dụng bởi người dùng khác." : "Số điện thoại đã được sử dụng bởi người dùng khác.",
      });
    }
  }

  const updatedEmployee = await updateEmployeeTransaction(id, {
    fullName,
    email,
    phone,
    position,
    workingStatus,
    hireDate,
    salary,
    level,
    description,
    gender,
    dateOfBirth
  });

  return res.status(200).json({
    success: true,
    message: "Cập nhật thông tin nhân viên thành công.",
    data: updatedEmployee,
  });
});

export const updateEmployeeAccountStatusApi = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const existingEmployee = await findEmployeeById(id);
  if (!existingEmployee) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy nhân viên này trên hệ thống.",
    });
  }

  const updatedEmployee = await updateEmployeeAccountStatus(id, status);

  return res.status(200).json({
    success: true,
    message: status === 'ACTIVE' ? "Đã mở khóa tài khoản nhân viên thành công." : "Đã khóa tài khoản nhân viên thành công.",
    data: updatedEmployee,
  });
});

export const resetEmployeePasswordApi = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existingEmployee = await findEmployeeById(id);
  if (!existingEmployee) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy nhân viên này trên hệ thống.",
    });
  }

  const newPassword = generateRandomPassword();
  const passwordHash = await hashPassword(newPassword);

  await updateEmployeePassword(id, passwordHash);

  // Gửi email bất đồng bộ
  sendResetPasswordEmail(existingEmployee.user.email, {
    fullName: existingEmployee.user.fullName,
    newPassword: newPassword,
  });

  return res.status(200).json({
    success: true,
    message: "Cấp lại mật khẩu thành công. Mật khẩu mới đã được gửi qua email của nhân viên.",
  });
});
