import { Router } from "express";
import { createPaymentUrl, vnpayReturn, createZaloPayOrder, zalopayCallback, zalopayCheckStatus } from "./payment.controller.js";

const router = Router();

router.post("/create_payment_url", createPaymentUrl);
router.get("/vnpay_return", vnpayReturn);

router.post('/create_zalopay_url', createZaloPayOrder);
router.post('/zalopay_callback', zalopayCallback);
router.post('/zalopay_check_status', zalopayCheckStatus);

export default router;
