import { Wallet, WalletTransaction, User, Booking, Notification } from "../../../models/index.js";
import { sequelize } from "../../config/database.js";
import Joi from "joi";
import { sendOtpEmail } from "../mail/mail.service.js";
import { otpStore } from "../../lib/otpStore.js";

// Hàm hỗ trợ tạo OTP 6 số
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

export const sendPaymentOtp = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);
    if (!user || !user.email) {
      return res.status(400).json({ success: false, message: "Không tìm thấy email của khách hàng" });
    }

    const otpCode = generateOtp();
    // Lưu OTP với thời gian sống 5 phút - dùng String để tránh lỗi type mismatch
    otpStore.set(String(userId), {
      code: otpCode,
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes
    });
    console.log('[sendPaymentOtp] stored OTP for userId:', String(userId), '| code:', otpCode);

    const isSent = await sendOtpEmail(user.email, otpCode, user.fullName);
    if (!isSent) {
      return res.status(500).json({ success: false, message: "Lỗi khi gửi email OTP" });
    }

    res.status(200).json({ success: true, message: "Đã gửi mã OTP đến email của bạn" });
  } catch (error) {
    console.error("Lỗi khi gửi OTP:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi gửi OTP" });
  }
};

export const sendAdminPaymentOtp = async (req, res) => {
  try {
    const { customerId } = req.body;
    if (!customerId) {
      return res.status(400).json({ success: false, message: "Thiếu ID khách hàng" });
    }
    
    const user = await User.findByPk(customerId);
    if (!user || !user.email) {
      return res.status(400).json({ success: false, message: "Không tìm thấy email của khách hàng" });
    }

    const otpCode = generateOtp();
    otpStore.set(String(customerId), {
      code: otpCode,
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes
    });
    console.log('[sendAdminPaymentOtp] stored OTP for userId:', String(customerId), '| code:', otpCode);

    const isSent = await sendOtpEmail(user.email, otpCode, user.fullName);
    if (!isSent) {
      return res.status(500).json({ success: false, message: "Lỗi khi gửi email OTP" });
    }

    res.status(200).json({ success: true, message: "Đã gửi mã OTP đến email của khách hàng" });
  } catch (error) {
    console.error("Lỗi khi gửi OTP Admin:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi gửi OTP" });
  }
};

export const getCustomerWalletForAdmin = async (req, res) => {
  try {
    const { customerId } = req.params;

    // Check if user is a CUSTOMER
    const user = await User.findByPk(customerId);
    if (!user) {
      return res.status(404).json({ success: false, message: "Không tìm thấy người dùng" });
    }
    if (user.role !== "CUSTOMER") {
      return res.status(400).json({ 
        success: false, 
        message: "Tài khoản này không phải khách hàng, không có ví khả dụng",
        notCustomer: true
      });
    }

    let wallet = await Wallet.findOne({
      where: { customerId },
      include: [
        {
          model: User,
          as: "customer",
          attributes: ["id", "fullName", "email", "phone"]
        }
      ]
    });

    if (!wallet) {
      wallet = await Wallet.create({ customerId, balance: 0, status: "ACTIVE" });
      wallet = await Wallet.findOne({
        where: { customerId },
        include: [{ model: User, as: "customer", attributes: ["id", "fullName", "email", "phone"] }]
      });
    }

    res.status(200).json({ success: true, data: wallet });
  } catch (error) {
    console.error("Lỗi khi lấy ví khách hàng cho admin:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống" });
  }
};

// API cho Khách Hàng

export const getMyWallet = async (req, res) => {
  try {
    const customerId = req.user.id;
    let wallet = await Wallet.findOne({
      where: { customerId },
      include: [
        {
          model: WalletTransaction,
          as: "transactions",
          separate: true,
          order: [["createdAt", "DESC"]],
          limit: 20,
        },
      ],
    });

    // Nếu chưa có ví thì tạo mới
    if (!wallet) {
      wallet = await Wallet.create({ customerId, balance: 0 });
      wallet.dataValues.transactions = [];
    }

    res.status(200).json({ success: true, data: wallet });
  } catch (error) {
    console.error("Lỗi lấy thông tin ví:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi lấy thông tin ví" });
  }
};

export const requestWithdrawal = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const customerId = req.user.id;
    const { amount, bankName, accountNumber, accountName } = req.body;

    const schema = Joi.object({
      amount: Joi.number().integer().min(50000).required().messages({
        "number.min": "Số tiền rút tối thiểu là 50,000đ",
        "any.required": "Vui lòng nhập số tiền rút",
      }),
      bankName: Joi.string().trim().required().messages({
        "string.empty": "Vui lòng nhập tên ngân hàng",
      }),
      accountNumber: Joi.string().trim().required().messages({
        "string.empty": "Vui lòng nhập số tài khoản",
      }),
      accountName: Joi.string().trim().required().messages({
        "string.empty": "Vui lòng nhập tên chủ tài khoản",
      }),
    });

    const { error } = schema.validate(req.body);
    if (error) {
      await transaction.rollback();
      return res.status(422).json({ success: false, message: error.details[0].message });
    }

    const wallet = await Wallet.findOne({ where: { customerId }, transaction });
    if (!wallet || wallet.balance < amount) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Số dư không đủ để thực hiện rút tiền" });
    }

    // Trừ tiền ví ngay lập tức
    wallet.balance = Number(wallet.balance) - amount;
    await wallet.save({ transaction });

    // Tạo giao dịch rút tiền
    const bankInfo = { bankName, accountNumber, accountName };
    const walletTransaction = await WalletTransaction.create(
      {
        walletId: wallet.id,
        amount,
        type: "WITHDRAWAL",
        status: "PENDING",
        description: `Rút tiền về ngân hàng ${bankName}`,
        bankInfo,
      },
      { transaction }
    );

    // Gửi thông báo cho Admin
    const admins = await User.findAll({ where: { role: "ADMIN" }, transaction });
    if (admins.length > 0) {
      const adminNotifications = admins.map(admin => ({
        userId: admin.id,
        title: "Yêu cầu rút tiền mới",
        content: `Có một yêu cầu rút ${amount.toLocaleString('vi-VN')}đ từ khách hàng. Vui lòng kiểm tra và xử lý.`,
        notificationType: "SYSTEM",
        referenceId: walletTransaction.id
      }));
      await Notification.bulkCreate(adminNotifications, { transaction });
    }

    await transaction.commit();
    res.status(200).json({ success: true, message: "Đã gửi yêu cầu rút tiền thành công", data: walletTransaction });
  } catch (error) {
    await transaction.rollback();
    console.error("Lỗi yêu cầu rút tiền:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi gửi yêu cầu rút tiền" });
  }
};

// API cho Admin

export const getWithdrawalRequests = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const where = { type: "WITHDRAWAL" };
    if (status) {
      where.status = status; // PENDING, COMPLETED, REJECTED
    }

    const { count, rows } = await WalletTransaction.findAndCountAll({
      where,
      include: [
        {
          model: Wallet,
          as: "wallet",
          include: [{ model: User, as: "customer", attributes: ["id", "fullName", "phone", "email"] }],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Lỗi lấy danh sách rút tiền:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi lấy danh sách yêu cầu rút tiền" });
  }
};

export const approveWithdrawal = async (req, res) => {
  try {
    const { id } = req.params;
    const walletTx = await WalletTransaction.findOne({ 
      where: { id, type: "WITHDRAWAL", status: "PENDING" },
      include: [{ model: Wallet, as: "wallet" }]
    });

    if (!walletTx) {
      return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu rút tiền hợp lệ hoặc đã được xử lý" });
    }

    walletTx.status = "COMPLETED";
    await walletTx.save();

    // Gửi thông báo cho Khách hàng
    if (walletTx.wallet && walletTx.wallet.customerId) {
      await Notification.create({
        userId: walletTx.wallet.customerId,
        title: "Yêu cầu rút tiền thành công",
        content: `Yêu cầu rút ${walletTx.amount.toLocaleString('vi-VN')}đ của bạn đã được chuyển khoản thành công.`,
        notificationType: "SYSTEM",
        referenceId: walletTx.id
      });
    }

    res.status(200).json({ success: true, message: "Đã duyệt yêu cầu rút tiền thành công" });
  } catch (error) {
    console.error("Lỗi duyệt rút tiền:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi duyệt rút tiền" });
  }
};

export const rejectWithdrawal = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { reason, adminNote } = req.body;
    const rejectReason = reason || adminNote || "Không xác định";

    const walletTx = await WalletTransaction.findOne({
      where: { id, type: "WITHDRAWAL", status: "PENDING" },
      include: [{ model: Wallet, as: "wallet" }],
      transaction,
    });

    if (!walletTx) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu rút tiền hợp lệ hoặc đã được xử lý" });
    }

    // Hoàn tiền lại vào ví
    const wallet = walletTx.wallet;
    wallet.balance = Number(wallet.balance) + Number(walletTx.amount);
    await wallet.save({ transaction });

    // Đổi trạng thái giao dịch
    walletTx.status = "REJECTED";
    walletTx.description = walletTx.description + ` - Lý do từ chối: ${rejectReason}`;
    await walletTx.save({ transaction });

    // Gửi thông báo cho Khách hàng
    if (wallet.customerId) {
      await Notification.create({
        userId: wallet.customerId,
        title: "Yêu cầu rút tiền bị từ chối",
        content: `Yêu cầu rút ${walletTx.amount.toLocaleString('vi-VN')}đ của bạn đã bị từ chối. Tiền đã được hoàn lại vào Ví. Lý do: ${rejectReason}`,
        notificationType: "SYSTEM",
        referenceId: walletTx.id
      }, { transaction });
    }

    await transaction.commit();
    res.status(200).json({ success: true, message: "Đã từ chối và hoàn tiền lại vào ví khách hàng" });
  } catch (error) {
    await transaction.rollback();
    console.error("Lỗi từ chối rút tiền:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi từ chối rút tiền" });
  }
};

// ============================================
// QUẢN LÝ VÍ (ADMIN / LỄ TÂN)
// ============================================

export const getAllWallets = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    const userWhereClause = { role: "CUSTOMER" };

    if (search) {
      const { Op } = require("sequelize");
      userWhereClause[Op.or] = [
        { fullName: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Wallet.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: "customer",
          where: userWhereClause,
          attributes: ["id", "fullName", "phone", "email"]
        }
      ],
      order: [["balance", "DESC"]],
      limit: Number(limit),
      offset: Number(offset)
    });

    res.status(200).json({
      success: true,
      data: rows,
      total: count,
      page: Number(page),
      totalPages: Math.ceil(count / limit)
    });
  } catch (error) {
    console.error("Lỗi lấy danh sách ví:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi lấy danh sách ví" });
  }
};

export const getAllTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 10, walletId, type } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (walletId) whereClause.walletId = walletId;
    if (type) whereClause.type = type;

    const { count, rows } = await WalletTransaction.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Wallet,
          as: "wallet",
          include: [{ model: User, as: "customer", attributes: ["id", "fullName", "phone"] }]
        }
      ],
      order: [["createdAt", "DESC"]],
      limit: Number(limit),
      offset: Number(offset)
    });

    res.status(200).json({
      success: true,
      data: rows,
      total: count,
      page: Number(page),
      totalPages: Math.ceil(count / limit)
    });
  } catch (error) {
    console.error("Lỗi lấy lịch sử giao dịch:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi lấy lịch sử giao dịch" });
  }
};
