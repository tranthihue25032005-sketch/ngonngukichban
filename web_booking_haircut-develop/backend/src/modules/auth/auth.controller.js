import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../../../models/user.model.js";
import Notification from "../../../models/notification.model.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { USER_ROLES, USER_STATUS } from "../../lib/constants.js";
import { hashPassword } from "../../lib/password.js";
import { checkEmailPhoneExist } from "../user/user.repository.js";

export const checkExists = asyncHandler(async (req, res) => {
  const { email, phone } = req.query;
  const check = await checkEmailPhoneExist(email, phone);
  return res.status(200).json({
    success: true,
    exists: check.exists,
    field: check.field
  });
});

export const register = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;

  const check = await checkEmailPhoneExist(email, phone);
  if (check.exists) {
    return res.status(409).json({
      success: false,
      message: check.field === 'email' ? "Email đã tồn tại trong hệ thống." : "Số điện thoại đã tồn tại trong hệ thống.",
    });
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: USER_ROLES.CUSTOMER,
    status: USER_STATUS.ACTIVE,
  });

  user.passwordHash = undefined;

  return res.status(201).json({
    success: true,
    message: "Đăng ký tài khoản thành công.",
    user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { emailOrPhone, password } = req.body;

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailOrPhone);
  const isPhone = /^0\d{9}$/.test(emailOrPhone);

  if (!isEmail && !isPhone) {
    return res.status(400).json({
      success: false,
      message: "Email hoặc số điện thoại không đúng định dạng.",
    });
  }

  const user = await User.findOne({where: isEmail ? { email: emailOrPhone } : { phone: emailOrPhone }});
  
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Email hoặc số điện thoại không đúng.",
    });
  }

  if (user.status === USER_STATUS.INACTIVE) {
    return res.status(403).json({
      success: false,
      message: "Tài khoản chưa được kích hoạt.",
    });
  }

  if (user.status === USER_STATUS.BLOCKED) {
    return res.status(403).json({
      success: false,
      message: "Tài khoản đã bị khóa.",
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      message: "Mật khẩu không đúng.",
    });
  }

  const accessToken = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "12h" },
  );

  user.passwordHash = undefined;

  return res.status(200).json({
    success: true,
    message: "Đăng nhập thành công.",
    data: {
      accessToken,
      user,
    },
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const user = await User.findByPk(userId);
  if (!user) {
    return res.status(404).json({ success: false, message: "Người dùng không tồn tại." });
  }

  const { fullName, phone, avatarUrl, gender, dateOfBirth } = req.body;

  if (fullName) user.fullName = fullName;
  if (phone) {
    const existing = await User.findOne({ where: { phone } });
    if (existing && existing.id !== userId) {
      return res.status(409).json({ success: false, message: "Số điện thoại đã được sử dụng." });
    }
    user.phone = phone;
  }
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
  if (gender !== undefined) user.gender = gender;
  if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;

  await user.save();
  
  if (user.role === "BARBER") {
    const { description } = req.body;
    if (description !== undefined) {
      try {
        const Employee = (await import("../employee/employee.model.js")).default;
        const Barber = (await import("../employee/employee.model.js")).Barber;
        const emp = await Employee.findOne({ where: { userId: user.id } });
        if (emp) {
          await Barber.update({ description }, { where: { employeeId: emp.id } });
        }
      } catch (err) {
        console.error("Failed to update barber description:", err);
      }
    }
  }

  user.passwordHash = undefined;

  try {
    await Notification.create({
      userId: user.id,
      title: "Cập nhật hồ sơ thành công",
      content: "Thông tin hồ sơ cá nhân của bạn đã được cập nhật thành công.",
      notificationType: "SYSTEM",
    });
  } catch (err) {
    console.error("Error creating notification for update profile:", err.message);
  }

  return res.status(200).json(user);
});

export const changeMyPassword = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { oldPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, message: "Mật khẩu mới phải từ 6 ký tự trở lên." });
  }

  const user = await User.findByPk(userId);
  if (!user) {
    return res.status(404).json({ success: false, message: "Người dùng không tồn tại." });
  }

  if (!oldPassword) {
    return res.status(400).json({ success: false, message: "Vui lòng nhập mật khẩu hiện tại." });
  }

  const isOldPasswordValid = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!isOldPasswordValid) {
    return res.status(400).json({ success: false, message: "Mật khẩu hiện tại không chính xác." });
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();

  try {
    await Notification.create({
      userId: user.id,
      title: "Đổi mật khẩu thành công",
      content: "Mật khẩu bảo vệ tài khoản của bạn vừa được thay đổi thành công.",
      notificationType: "SYSTEM",
    });
  } catch (err) {
    console.error("Error creating notification for change password:", err.message);
  }

  return res.status(200).json({ success: true, message: "Đổi mật khẩu thành công." });
});

