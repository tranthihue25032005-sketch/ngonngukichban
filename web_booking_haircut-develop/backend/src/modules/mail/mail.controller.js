import { sendBookingConfirmation, sendCancellationEmail, sendCheckoutInvoiceEmail, sendReviewReminderEmail } from './mail.service.js';
import { asyncHandler } from "../../lib/asyncHandler.js";

export const handleBookingSuccess = asyncHandler(async (req, res) => {
    const { email, customerName, time, date, barberName, services, originalAmount, discountAmount, totalAmount, depositAmount, bookingCode } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
    const sent = await sendBookingConfirmation(email, { customerName, time, date, barberName, services, originalAmount, discountAmount, totalAmount, depositAmount, booking_code: bookingCode });
    if (sent) res.status(200).json({ success: true, message: 'Email sent successfully' });
    else res.status(500).json({ success: false, message: 'Failed to send booking confirmation email' });
});

export const handleBookingCancel = asyncHandler(async (req, res) => {
    const { email, customerName, time, date, barberName, services, totalAmount, originalAmount, refundAmount, bookingCode, message } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
    const sent = await sendCancellationEmail(email, { customerName, time, date, barberName, services, totalAmount, originalAmount, refundAmount, booking_code: bookingCode, message });
    if (sent) res.status(200).json({ success: true, message: 'Email sent successfully' });
    else res.status(500).json({ success: false, message: 'Failed to send cancellation email' });
});

export const handleInvoiceReceipt = asyncHandler(async (req, res) => {
    const { email, invoiceData } = req.body;
    if (!email || !invoiceData) return res.status(400).json({ success: false, message: 'Email and invoiceData are required' });
    const sent = await sendCheckoutInvoiceEmail(email, invoiceData);
    if (sent) res.status(200).json({ success: true, message: 'Email sent successfully' });
    else res.status(500).json({ success: false, message: 'Failed to send invoice receipt email' });
});

export const handleReviewReminder = asyncHandler(async (req, res) => {
    const { email, bookingCode, customerName } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
    const sent = await sendReviewReminderEmail(email, { bookingCode, customerName });
    if (sent) res.status(200).json({ success: true, message: 'Email sent successfully' });
    else res.status(500).json({ success: false, message: 'Failed to send review reminder email' });
});
