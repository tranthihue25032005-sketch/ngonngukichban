import User from "./user.model.js";
import Employee from "./employee.model.js";
import Barber from "./barber.model.js";
import BarberSchedule from "./barberSchedule.model.js";
import ServiceCategory from "./serviceCategory.model.js";
import Service from "./service.model.js";
import Voucher from "./voucher.model.js";
import Booking from "./booking.model.js";
import BookingService from "./bookingService.model.js";
import BookingStatusLog from "./bookingStatusLog.model.js";
import Payment from "./payment.model.js";
import Review from "./review.model.js";
import ServiceReview from "./serviceReview.model.js";
import Invoice from "./invoice.model.js";
import InvoiceDetail from "./invoiceDetail.model.js";
import Notification from "./notification.model.js";
import Hairstyle from "./hairstyle.model.js";
import HairstyleImage from "./hairstyleImage.model.js";
import HairstyleFavorite from "./hairstyleFavorite.model.js";
import FaceAnalysis from "./faceAnalysis.model.js";
import Wallet from "./wallet.model.js";
import WalletTransaction from "./walletTransaction.model.js";
import EmployeeSalary from "./employeeSalary.model.js";
import Conversation from "./conversation.model.js";
import Message from "./message.model.js";
import ConversationLog from "./conversationLog.model.js";

// User <-> Employee (1:1)
User.hasOne(Employee, { foreignKey: "user_id", as: "employee" });
Employee.belongsTo(User, { foreignKey: "user_id", as: "user" });

// Employee <-> Barber (1:1)
Employee.hasOne(Barber, { foreignKey: "employee_id", as: "barber" });
Barber.belongsTo(Employee, { foreignKey: "employee_id", as: "employee" });

// Barber -> BarberSchedule (1:N)
Barber.hasMany(BarberSchedule, { foreignKey: "barber_id", as: "schedules" });
BarberSchedule.belongsTo(Barber, { foreignKey: "barber_id", as: "barber" });

// ServiceCategory -> Service (1:N)
ServiceCategory.hasMany(Service, { foreignKey: "category_id", as: "services" });
Service.belongsTo(ServiceCategory, { foreignKey: "category_id", as: "category" });

// User (customer) -> Booking (1:N)
User.hasMany(Booking, { foreignKey: "customer_id", as: "bookings" });
Booking.belongsTo(User, { foreignKey: "customer_id", as: "customer" });

// Barber -> Booking (1:N)
Barber.hasMany(Booking, { foreignKey: "barber_id", as: "bookings" });
Booking.belongsTo(Barber, { foreignKey: "barber_id", as: "barber" });

// Voucher -> Booking (1:N)
Voucher.hasMany(Booking, { foreignKey: "voucher_id", as: "bookings" });
Booking.belongsTo(Voucher, { foreignKey: "voucher_id", as: "voucher" });

// Booking -> BookingService (1:N)
Booking.hasMany(BookingService, { foreignKey: "booking_id", as: "bookingServices" });
BookingService.belongsTo(Booking, { foreignKey: "booking_id", as: "booking" });

// Service -> BookingService (1:N)
Service.hasMany(BookingService, { foreignKey: "service_id", as: "bookingServices" });
BookingService.belongsTo(Service, { foreignKey: "service_id", as: "service" });

// Employee -> BookingService (1:N)
Employee.hasMany(BookingService, { foreignKey: "employee_id", as: "bookingServices" });
BookingService.belongsTo(Employee, { foreignKey: "employee_id", as: "employee" });

// Booking -> BookingStatusLog (1:N)
Booking.hasMany(BookingStatusLog, { foreignKey: "booking_id", as: "statusLogs" });
BookingStatusLog.belongsTo(Booking, { foreignKey: "booking_id", as: "booking" });

// User -> BookingStatusLog (1:N) (changed_by)
User.hasMany(BookingStatusLog, { foreignKey: "changed_by", as: "statusChanges" });
BookingStatusLog.belongsTo(User, { foreignKey: "changed_by", as: "changedByUser" });

// Booking -> Payment (1:N)
Booking.hasMany(Payment, { foreignKey: "booking_id", as: "payments" });
Payment.belongsTo(Booking, { foreignKey: "booking_id", as: "booking" });

// Booking <-> Review (1:1)
Booking.hasOne(Review, { foreignKey: "booking_id", as: "review" });
Review.belongsTo(Booking, { foreignKey: "booking_id", as: "booking" });

// User (customer) -> Review (1:N)
User.hasMany(Review, { foreignKey: "customer_id", as: "reviews" });
Review.belongsTo(User, { foreignKey: "customer_id", as: "customer" });

// Barber -> Review (1:N)
Barber.hasMany(Review, { foreignKey: "barber_id", as: "reviews" });
Review.belongsTo(Barber, { foreignKey: "barber_id", as: "barber" });

// Review -> ServiceReview (1:N)
Review.hasMany(ServiceReview, { foreignKey: "reviewId", as: "serviceReviews" });
ServiceReview.belongsTo(Review, { foreignKey: "reviewId", as: "review" });

// BookingService -> ServiceReview (1:N)
BookingService.hasMany(ServiceReview, { foreignKey: "booking_service_id", as: "serviceReviews" });
ServiceReview.belongsTo(BookingService, { foreignKey: "booking_service_id", as: "bookingService" });

// Booking <-> Invoice (1:1)
Booking.hasOne(Invoice, { foreignKey: "booking_id", as: "invoice" });
Invoice.belongsTo(Booking, { foreignKey: "booking_id", as: "booking" });

// Employee (receptionist) -> Invoice (1:N)
Employee.hasMany(Invoice, { foreignKey: "receptionist_id", as: "invoices" });
Invoice.belongsTo(Employee, { foreignKey: "receptionist_id", as: "receptionist" });

// Invoice -> InvoiceDetail (1:N)
Invoice.hasMany(InvoiceDetail, { foreignKey: "invoice_id", as: "details" });
InvoiceDetail.belongsTo(Invoice, { foreignKey: "invoice_id", as: "invoice" });

// BookingService -> InvoiceDetail (1:N)
BookingService.hasMany(InvoiceDetail, { foreignKey: "booking_service_id", as: "invoiceDetails" });
InvoiceDetail.belongsTo(BookingService, { foreignKey: "booking_service_id", as: "bookingService" });

// User -> Notification (1:N)
User.hasMany(Notification, { foreignKey: "user_id", as: "notifications" });
Notification.belongsTo(User, { foreignKey: "user_id", as: "user" });

// Hairstyle -> HairstyleImage (1:N)
Hairstyle.hasMany(HairstyleImage, { foreignKey: "hairstyle_id", as: "images" });
HairstyleImage.belongsTo(Hairstyle, { foreignKey: "hairstyle_id", as: "hairstyle" });

// User -> HairstyleFavorite (1:N)
User.hasMany(HairstyleFavorite, { foreignKey: "customerId", as: "hairstyleFavorites" });
HairstyleFavorite.belongsTo(User, { foreignKey: "customerId", as: "customer" });

// Hairstyle -> HairstyleFavorite (1:N)
Hairstyle.hasMany(HairstyleFavorite, { foreignKey: "hairstyleId", as: "favorites" });
HairstyleFavorite.belongsTo(Hairstyle, { foreignKey: "hairstyleId", as: "hairstyle" });

// User -> FaceAnalysis (1:N)
User.hasMany(FaceAnalysis, { foreignKey: "customer_id", as: "faceAnalyses" });
FaceAnalysis.belongsTo(User, { foreignKey: "customer_id", as: "customer" });

// User <-> Wallet (1:1)
User.hasOne(Wallet, { foreignKey: "customer_id", as: "wallet" });
Wallet.belongsTo(User, { foreignKey: "customer_id", as: "customer" });

// Wallet -> WalletTransaction (1:N)
Wallet.hasMany(WalletTransaction, { foreignKey: "wallet_id", as: "transactions" });
WalletTransaction.belongsTo(Wallet, { foreignKey: "wallet_id", as: "wallet" });

// User -> EmployeeSalary (1:N)
User.hasMany(EmployeeSalary, { foreignKey: "employee_id", as: "salaries" });
EmployeeSalary.belongsTo(User, { foreignKey: "employee_id", as: "employee" });

// Conversation -> Message (1:N)
Conversation.hasMany(Message, { foreignKey: "conversation_id", as: "messages" });
Message.belongsTo(Conversation, { foreignKey: "conversation_id", as: "conversation" });

// Conversation -> ConversationLog (1:N)
Conversation.hasMany(ConversationLog, { foreignKey: "conversation_id", as: "logs" });
ConversationLog.belongsTo(Conversation, { foreignKey: "conversation_id", as: "conversation" });

export {
  User,
  Employee,
  Barber,
  BarberSchedule,
  ServiceCategory,
  Service,
  Voucher,
  Booking,
  BookingService,
  BookingStatusLog,
  Payment,
  Review,
  ServiceReview,
  Invoice,
  InvoiceDetail,
  Notification,
  Hairstyle,
  HairstyleImage,
  HairstyleFavorite,
  FaceAnalysis,
  Wallet,
  WalletTransaction,
  EmployeeSalary,
  Conversation,
  Message,
  ConversationLog,
};
