import { Op } from "sequelize";
import {
  Invoice,
  InvoiceDetail,
  Booking,
  User,
  Employee,
  Payment,
  Voucher,
  BookingStatusLog,
  BookingService,
  Service,
  Barber
} from "../../../models/index.js";

export const getInvoices = async (filters, pagination) => {
  const { search, paymentStatus, paymentMethod, startDate, endDate } = filters;
  const { offset, limit } = pagination;

  const invoiceWhere = {};
  const bookingWhere = {};
  const paymentWhere = {};

  if (search) {
    invoiceWhere[Op.or] = [
      { invoiceCode: { [Op.like]: `%${search}%` } },
      { '$booking.customer.full_name$': { [Op.like]: `%${search}%` } },
      { '$booking.customer.phone$': { [Op.like]: `%${search}%` } }
    ];
  }

  if (paymentStatus) {
    bookingWhere.paymentStatus = paymentStatus;
  }

  if (paymentMethod) {
    paymentWhere.paymentMethod = paymentMethod;
  }

  if (startDate || endDate) {
    invoiceWhere.createdAt = {};
    if (startDate) {
      invoiceWhere.createdAt[Op.gte] = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      invoiceWhere.createdAt[Op.lte] = end;
    }
  }

  const result = await Invoice.findAndCountAll({
    where: invoiceWhere,
    offset,
    limit,
    order: [["created_at", "DESC"]],
    include: [
      {
        model: Booking,
        as: "booking",
        where: bookingWhere,
        include: [
          {
            model: User,
            as: "customer",
            attributes: ["id", "fullName", "phone", "email"]
          },
          {
            model: Payment,
            as: "payments",
            where: Object.keys(paymentWhere).length > 0 ? paymentWhere : undefined,
          },
          {
            model: Voucher,
            as: "voucher"
          },
          {
            model: Barber,
            as: "barber",
            include: [
              {
                model: Employee,
                as: "employee",
                include: [{ model: User, as: "user", attributes: ["fullName"] }]
              }
            ]
          },
          {
            model: BookingService,
            as: "bookingServices",
            where: {
              status: { [Op.ne]: "CANCELLED" }
            },
            required: false,
            include: [{ model: Service, as: "service", attributes: ["name", "price"] }]
          }
        ]
      },
      {
        model: Employee,
        as: "receptionist",
        attributes: ["id"],
        include: [{ model: User, as: "user", attributes: ["fullName"] }]
      }
    ],
    distinct: true
  });

  return result;
};

export const getInvoiceById = async (invoiceId) => {
  const invoice = await Invoice.findByPk(invoiceId, {
    include: [
      {
        model: InvoiceDetail,
        as: "details"
      },
      {
        model: Booking,
        as: "booking",
        include: [
          {
            model: User,
            as: "customer",
            attributes: ["id", "fullName", "phone", "email"]
          },
          {
            model: Barber,
            as: "barber",
            include: [{ model: Employee, as: "employee", include: [{ model: User, as: "user", attributes: ["fullName"] }] }]
          },
          {
            model: Payment,
            as: "payments"
          },
          {
            model: Voucher,
            as: "voucher"
          },
          {
            model: BookingStatusLog,
            as: "statusLogs",
            include: [{ model: User, as: "changedByUser", attributes: ["fullName"] }]
          }
        ]
      },
      {
        model: Employee,
        as: "receptionist",
        attributes: ["id"],
        include: [{ model: User, as: "user", attributes: ["fullName"] }]
      }
    ]
  });

  return invoice;
};
