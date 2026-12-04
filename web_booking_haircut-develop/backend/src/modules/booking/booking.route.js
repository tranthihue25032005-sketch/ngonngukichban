import { Router } from "express";
import { validate, validateQuery } from "../../middlewares/validate.js";
import { authenticate, authorize, optionalAuthenticate } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./booking.controller.js";
import {
  getAvailableSlotsSchema,
  createBookingSchema,
  cancelBookingSchema,
  addServiceToBookingSchema,
  reassignBarberSchema,
  getBookingsSchema,
  rescheduleBookingSchema,
  updateBookingInfoSchema,
  getBookingMetricsSchema,
  removeServiceFromBookingSchema,
} from "./booking.validation.js";

const router = Router();

router.get("/dashboard-metrics", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validateQuery(getBookingMetricsSchema), controller.getBookingMetrics);

router.get("/", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validateQuery(getBookingsSchema), controller.getBookings);
router.get("/my-bookings", authenticate, authorize(USER_ROLES.CUSTOMER), validateQuery(getBookingsSchema), controller.getMyBookings);
router.get("/my-bookings/:id", authenticate, authorize(USER_ROLES.CUSTOMER), controller.getMyBookingDetail);

// Thợ cắt tóc xem danh sách công việc
router.get("/my-jobs", authenticate, authorize(USER_ROLES.BARBER), validateQuery(getBookingsSchema), controller.getMyJobs);

router.get("/available-slots", optionalAuthenticate, validateQuery(getAvailableSlotsSchema), controller.getAvailableSlots);

router.get("/available-barbers", optionalAuthenticate, controller.getAvailableBarbersForSlot);

router.get("/:id", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.getBookingDetail);

router.post("/", authenticate, validate(createBookingSchema), controller.createBooking);

router.put("/:id/confirm", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.confirmBooking);

router.put("/:id/cancel", authenticate, validate(cancelBookingSchema), controller.cancelBooking);

router.put("/:id/pay-deposit-wallet", authenticate, authorize(USER_ROLES.CUSTOMER), controller.payBookingDepositWithWallet);

router.put("/:id/check-in", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.checkInBooking);

router.put("/:id/start-service", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.startServiceBooking);

router.put("/:id/complete", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.completeServiceBooking);

router.put("/:id/no-show", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.markNoShow);

router.get("/:id/checkout-preview", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.getCheckoutPreview);

router.put("/:id/checkout", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.checkoutBooking);

router.put("/:id/add-service", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validate(addServiceToBookingSchema), controller.addServiceToBooking);

router.put("/:id/update-services", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validate(addServiceToBookingSchema), controller.updateBookingServices);

router.delete("/:id/remove-service", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validate(removeServiceFromBookingSchema), controller.removeServiceFromBooking);

router.get("/:id/check-reassign", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.checkBarberAvailabilityForReassign);

router.put("/:id/reassign", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validate(reassignBarberSchema), controller.reassignBarber);

router.put("/:id/reschedule", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validate(rescheduleBookingSchema), controller.rescheduleBooking);

router.put("/:id/info", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validate(updateBookingInfoSchema), controller.updateBookingInfo);

router.put("/:id/confirm-proposal", authenticate, controller.confirmProposal);

router.put("/:id/reject-proposal", authenticate, controller.rejectProposal);

export default router;
