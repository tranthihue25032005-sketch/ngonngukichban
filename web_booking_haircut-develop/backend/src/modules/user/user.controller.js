import { asyncHandler } from "../../lib/asyncHandler.js";
import { generateRandomPassword, hashPassword } from "../../lib/password.js";
import { sendResetPasswordEmail } from "../mail/mail.service.js";
import { findAllCustomers, findCustomerById, checkEmailPhoneExist, createCustomer, updateCustomer, updateCustomerStatus, updateCustomerPassword } from "./user.repository.js";

export const getCustomers = asyncHandler(async (req, res) => {
  const { search, status, page, limit, sortBy, sortOrder } = req.query;
  const result = await findAllCustomers({ search, status, page, limit, sortBy, sortOrder });

  return res.status(200).json({success: true, data: result});
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const customer = await findCustomerById(id);

  if (!customer) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy khách hàng này trên hệ thống.",
    });
  }

  return res.status(200).json({ success: true, data: customer });
});

export const createCustomerApi = asyncHandler(async (req, res) => {
  const { fullName, email, phone, gender, dateOfBirth } = req.body;

  const check = await checkEmailPhoneExist(email, phone);
  if (check.exists) {
    return res.status(409).json({
      success: false,
      message: check.field === 'email' ? "Email đã tồn tại trong hệ thống." : "Số điện thoại đã tồn tại trong hệ thống.",
    });
  }

  const randomPassword = generateRandomPassword();
  const passwordHash = await hashPassword(randomPassword);

  const newUser = await createCustomer({ fullName, email, phone, gender, dateOfBirth, passwordHash });

  newUser.passwordHash = undefined;

  return res.status(201).json({
    success: true,
    message: "Tạo khách hàng mới thành công.",
    data: newUser,
  });
});

export const updateCustomerApi = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { fullName, email, phone, status, gender, dateOfBirth } = req.body;

  const existingCustomer = await findCustomerById(id);
  if (!existingCustomer) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy khách hàng này trên hệ thống.",
    });
  }

  if (email || phone) {
    const check = await checkEmailPhoneExist(email, phone, id);
    if (check.exists) {
      return res.status(409).json({
        success: false,
        message: check.field === 'email' ? "Email đã được sử dụng bởi người dùng khác." : "Số điện thoại đã được sử dụng bởi người dùng khác.",
      });
    }
  }

  const updatedUser = await updateCustomer(id, { fullName, email, phone, status, gender, dateOfBirth });

  updatedUser.passwordHash = undefined;

  return res.status(200).json({
    success: true,
    message: "Cập nhật thông tin khách hàng thành công.",
    data: updatedUser,
  });
});

export const updateCustomerStatusApi = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const existingCustomer = await findCustomerById(id);
  if (!existingCustomer) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy khách hàng này trên hệ thống.",
    });
  }

  const updatedUser = await updateCustomerStatus(id, status);
  updatedUser.passwordHash = undefined;

  return res.status(200).json({
    success: true,
    message: status === 'ACTIVE' ? "Đã mở khóa tài khoản thành công." : "Đã khóa tài khoản thành công.",
    data: updatedUser,
  });
});

export const resetCustomerPasswordApi = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existingCustomer = await findCustomerById(id);
  if (!existingCustomer) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy khách hàng này trên hệ thống.",
    });
  }

  const newPassword = generateRandomPassword();
  const passwordHash = await hashPassword(newPassword);

  await updateCustomerPassword(id, passwordHash);

  // Gửi email bất đồng bộ
  sendResetPasswordEmail(existingCustomer.email, {
    fullName: existingCustomer.fullName,
    newPassword: newPassword,
  });

  return res.status(200).json({
    success: true,
    message: "Cấp lại mật khẩu thành công. Mật khẩu mới đã được gửi qua email của khách hàng.",
  });
});
