import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./wallet.controller.js";

const router = Router();

// Khách hàng
router.get("/my-wallet", authenticate, authorize(USER_ROLES.CUSTOMER), controller.getMyWallet);
router.post("/withdraw", authenticate, authorize(USER_ROLES.CUSTOMER), controller.requestWithdrawal);
router.post("/send-otp", authenticate, authorize(USER_ROLES.CUSTOMER), controller.sendPaymentOtp);

// Admin
// Admin & Lễ tân
router.get("/admin/all", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.getAllWallets);
router.get("/admin/transactions", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.getAllTransactions);
router.get("/admin/customer/:customerId", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.getCustomerWalletForAdmin);
router.post("/admin/send-otp", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.sendAdminPaymentOtp);

// Admin (Withdrawals processing)
router.get("/withdrawals", authenticate, authorize(USER_ROLES.ADMIN), controller.getWithdrawalRequests);
router.put("/withdrawals/:id/approve", authenticate, authorize(USER_ROLES.ADMIN), controller.approveWithdrawal);
router.put("/withdrawals/:id/reject", authenticate, authorize(USER_ROLES.ADMIN), controller.rejectWithdrawal);

export default router;
