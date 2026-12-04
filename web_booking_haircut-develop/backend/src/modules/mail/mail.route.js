import { Router } from 'express';
import { handleBookingSuccess, handleBookingCancel, handleInvoiceReceipt, handleReviewReminder } from './mail.controller.js';

const router = Router();

router.post('/booking-success', handleBookingSuccess);
router.post('/booking-cancel', handleBookingCancel);
router.post('/invoice-receipt', handleInvoiceReceipt);
router.post('/review-reminder', handleReviewReminder);

export default router;
