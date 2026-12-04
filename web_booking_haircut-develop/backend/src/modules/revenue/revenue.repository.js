import { Op, Sequelize } from "sequelize";
import { Invoice, Payment, Booking, User, Barber, Employee, BookingService, Service, Review } from "../../../models/index.js";

export const getDashboardMetrics = async (filters = {}) => {
  const { startDate, endDate } = filters;
  const bookingWhere = {};
  const userWhere = { role: 'CUSTOMER' };
  const invoiceWhere = {};

  if (startDate || endDate) {
    if (startDate) {
      const [y, m, d] = startDate.split('-');
      const start = new Date(y, m - 1, d, 0, 0, 0);
      bookingWhere.bookingDate = { [Op.gte]: start };
      userWhere.created_at = { [Op.gte]: start };
      invoiceWhere.created_at = { [Op.gte]: start };
    }
    if (endDate) {
      const [y, m, d] = endDate.split('-');
      const end = new Date(y, m - 1, d, 23, 59, 59, 999);
      if (bookingWhere.bookingDate) {
        bookingWhere.bookingDate[Op.lte] = end;
      } else {
        bookingWhere.bookingDate = { [Op.lte]: end };
      }
      
      if (userWhere.created_at) {
        userWhere.created_at[Op.lte] = end;
      } else {
        userWhere.created_at = { [Op.lte]: end };
      }

      if (invoiceWhere.created_at) {
        invoiceWhere.created_at[Op.lte] = end;
      } else {
        invoiceWhere.created_at = { [Op.lte]: end };
      }
    }
  }

  // 1. Booking Stats
  const bookings = await Booking.findAll({
    where: bookingWhere,
    attributes: ['status', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
    group: ['status'],
    raw: true,
  });

  let totalBookings = 0;
  let completedBookings = 0;
  let cancelledBookings = 0;
  let pendingConfirmation = 0;
  let confirmed = 0;
  let checkedIn = 0;
  let inProgress = 0;
  let noShow = 0;

  bookings.forEach((b) => {
    const count = parseInt(b.count, 10);
    totalBookings += count;
    if (b.status === 'COMPLETED') completedBookings += count;
    else if (b.status === 'PENDING_CONFIRMATION') pendingConfirmation += count;
    else if (b.status === 'CONFIRMED') confirmed += count;
    else if (b.status === 'CHECKED_IN') checkedIn += count;
    else if (b.status === 'IN_PROGRESS') inProgress += count;
    else if (b.status === 'CANCELLED') cancelledBookings += count;
    else if (b.status === 'NO_SHOW') noShow += count;
  });

  // 2. Revenue
  const revenueData = await Invoice.findAll({
    where: invoiceWhere,
    include: [
      {
        model: Booking,
        as: "booking",
        required: true,
        where: { status: 'COMPLETED' },
        attributes: [],
      },
    ],
    attributes: [
      [Sequelize.fn("SUM", Sequelize.col("Invoice.total_amount")), "totalRevenue"],
    ],
    raw: true,
  });
  const totalRevenue = parseFloat(revenueData[0]?.totalRevenue || 0);

  // 3. Customer Stats
  const totalCustomers = await User.count({ where: { role: 'CUSTOMER' } });
  let newCustomers = 0;
  if (startDate || endDate) {
    newCustomers = await User.count({ where: userWhere });
  } else {
    newCustomers = totalCustomers;
  }
  const returningCustomers = totalCustomers - newCustomers;

  // 4. Top Services
  const topServicesData = await BookingService.findAll({
    include: [
      {
        model: Booking,
        as: 'booking',
        required: true,
        where: { ...bookingWhere, status: 'COMPLETED' },
        attributes: []
      },
      {
        model: Service,
        as: 'service',
        required: true,
        attributes: ['name']
      }
    ],
    attributes: [
      'service_id',
      [Sequelize.fn('COUNT', Sequelize.col('BookingService.id')), 'usageCount']
    ],
    group: ['service_id', 'service.id', 'service.name'],
    order: [[Sequelize.fn('COUNT', Sequelize.col('BookingService.id')), 'DESC']],
    limit: 5,
    raw: true,
  });
  
  const topServices = topServicesData.map(s => ({
    name: s['service.name'],
    count: parseInt(s.usageCount, 10)
  }));

  // 5. Barber Stats
  const barberStats = await Barber.findAll({
    include: [
      {
        model: Employee,
        as: 'employee',
        include: [{ model: User, as: 'user', attributes: ['fullName', 'avatarUrl'] }]
      }
    ],
    attributes: ['id']
  });

  const barberStatsResult = [];
  for (const b of barberStats) {
    const barberId = b.id;
    const name = b.employee?.user?.fullName || `Barber ${barberId}`;
    
    const totalB = await Booking.count({ where: { ...bookingWhere, barberId } });
    const completedB = await Booking.count({ where: { ...bookingWhere, barberId, status: 'COMPLETED' } });
    
    const reviewData = await Review.findAll({
      where: { barberId, status: 'APPROVED' },
      attributes: [
        [Sequelize.fn('AVG', Sequelize.col('barber_rating')), 'avgRating'],
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'totalReviews']
      ],
      raw: true
    });
    
    const avgRating = parseFloat(reviewData[0]?.avgRating || 0).toFixed(1);
    const totalReviews = parseInt(reviewData[0]?.totalReviews || 0, 10);

    barberStatsResult.push({
      id: barberId,
      name,
      avatar: b.employee?.user?.avatarUrl || null,
      totalBookings: totalB,
      completedBookings: completedB,
      averageRating: parseFloat(avgRating),
      totalReviews
    });
  }

  // 6. Revenue Trend
  let dateTruncString = 'day';
  const groupField = Sequelize.fn('date_trunc', dateTruncString, Sequelize.col('Invoice.created_at'));
  const revenueTrend = await Invoice.findAll({
    where: invoiceWhere,
    include: [
      {
        model: Booking,
        as: "booking",
        required: true,
        where: { status: 'COMPLETED' },
        attributes: [],
      }
    ],
    attributes: [
      [groupField, 'date'],
      [Sequelize.fn('SUM', Sequelize.col('Invoice.total_amount')), 'totalRevenue']
    ],
    group: [groupField],
    order: [[groupField, 'ASC']],
    raw: true,
  });

  // 7. Booking Trend
  const bookingGroupField = Sequelize.fn('date_trunc', dateTruncString, Sequelize.col('booking_date'));
  const bookingTrendData = await Booking.findAll({
    where: bookingWhere,
    attributes: [
      [bookingGroupField, 'date'],
      [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
    ],
    group: [bookingGroupField],
    order: [[bookingGroupField, 'ASC']],
    raw: true,
  });

  // 8. Revenue By Service
  const revenueByServiceData = await BookingService.findAll({
    include: [
      {
        model: Booking,
        as: 'booking',
        required: true,
        where: { ...bookingWhere, status: 'COMPLETED' },
        attributes: []
      },
      {
        model: Service,
        as: 'service',
        required: true,
        attributes: ['name']
      }
    ],
    attributes: [
      'service_id',
      [Sequelize.fn('SUM', Sequelize.col('service_price')), 'revenue']
    ],
    group: ['service_id', 'service.id', 'service.name'],
    order: [[Sequelize.fn('SUM', Sequelize.col('service_price')), 'DESC']],
    limit: 5,
    raw: true,
  });

  // 9. Peak Hours
  const peakHoursData = await Booking.findAll({
    where: bookingWhere,
    attributes: [
      [Sequelize.fn('EXTRACT', Sequelize.literal('HOUR FROM "start_time"')), 'hour'],
      [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
    ],
    group: [Sequelize.fn('EXTRACT', Sequelize.literal('HOUR FROM "start_time"'))],
    order: [[Sequelize.fn('EXTRACT', Sequelize.literal('HOUR FROM "start_time"')), 'ASC']],
    raw: true,
  });

  // 10. Additional Metrics (Today, Month, Refund, Commission, Payment Method, Voucher)
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  // Today Revenue (always explicit today regardless of filter)
  const todayRevenueData = await Invoice.findAll({
    where: { created_at: { [Op.between]: [startOfToday, endOfToday] } },
    include: [{ model: Booking, as: "booking", required: true, attributes: [], where: { status: 'COMPLETED' } }],
    attributes: [[Sequelize.fn("SUM", Sequelize.col("Invoice.total_amount")), "revenue"]],
    raw: true,
  });
  const todayRevenue = parseFloat(todayRevenueData[0]?.revenue || 0);

  // Month Revenue (always explicit this month regardless of filter)
  const monthRevenueData = await Invoice.findAll({
    where: { created_at: { [Op.between]: [startOfMonth, endOfMonth] } },
    include: [{ model: Booking, as: "booking", required: true, attributes: [], where: { status: 'COMPLETED' } }],
    attributes: [[Sequelize.fn("SUM", Sequelize.col("Invoice.total_amount")), "revenue"]],
    raw: true,
  });
  const monthRevenue = parseFloat(monthRevenueData[0]?.revenue || 0);

  // Total Refund (respects date filter)
  const refundData = await Payment.findAll({
    where: {
      [Op.or]: [
        { paymentStatus: 'REFUNDED' },
        { refundStatus: 'SUCCESS' }
      ]
    },
    include: [
      {
        model: Booking,
        as: 'booking',
        required: true,
        attributes: [],
        include: [
          {
            model: Invoice,
            as: 'invoice',
            required: true,
            attributes: [],
            where: invoiceWhere
          }
        ]
      }
    ],
    attributes: [[Sequelize.fn('SUM', Sequelize.col('refund_amount')), 'totalRefund']],
    raw: true
  });
  const totalRefund = parseFloat(refundData[0]?.totalRefund || 0);

  // Total Commission (respects date filter)
  // Calling getBarberIncomes helper
  const barberIncomesData = await getBarberIncomes(filters);
  const totalCommission = barberIncomesData.reduce((sum, b) => sum + parseFloat(b.totalCommission || 0), 0);

  // Revenue By Payment Method
  const paymentMethodData = await Payment.findAll({
    where: { paymentStatus: 'SUCCESS' },
    include: [{
      model: Booking,
      as: 'booking',
      required: true,
      attributes: [],
      where: bookingWhere,
      include: [{
        model: Invoice,
        as: 'invoice',
        required: true,
        attributes: [],
        where: invoiceWhere
      }]
    }],
    attributes: [
      'paymentMethod',
      [Sequelize.fn('SUM', Sequelize.col('amount')), 'revenue']
    ],
    group: ['paymentMethod'],
    raw: true
  });
  const revenueByPaymentMethod = paymentMethodData.map(p => ({
    method: p.paymentMethod,
    revenue: parseFloat(p.revenue || 0)
  }));

  // Voucher Stats (respects date filter)
  const voucherDataAgg = await Invoice.findAll({
    where: { ...invoiceWhere, voucherDiscount: { [Op.gt]: 0 } },
    include: [{ model: Booking, as: 'booking', required: true, attributes: [], where: { ...bookingWhere, status: 'COMPLETED' } }],
    attributes: [
      [Sequelize.fn('SUM', Sequelize.col('voucher_discount')), 'totalDiscount'],
      [Sequelize.fn('COUNT', Sequelize.col('Invoice.id')), 'usageCount']
    ],
    raw: true
  });
  const voucherStats = {
    totalDiscount: parseFloat(voucherDataAgg[0]?.totalDiscount || 0),
    usageCount: parseInt(voucherDataAgg[0]?.usageCount || 0, 10)
  };

  return {
    bookingStats: {
      total: totalBookings,
      completed: completedBookings,
      cancelled: cancelledBookings,
      pendingConfirmation,
      confirmed,
      checkedIn,
      inProgress,
      noShow
    },
    revenue: {
      total: totalRevenue,
      trend: revenueTrend.map(r => ({
        date: r.date,
        revenue: parseFloat(r.totalRevenue)
      }))
    },
    customerStats: {
      total: totalCustomers,
      new: newCustomers,
      returning: returningCustomers
    },
    topServices,
    barberStats: barberStatsResult.sort((a,b) => b.completedBookings - a.completedBookings).slice(0, 5),
    bookingTrend: bookingTrendData.map(b => ({
      date: b.date,
      count: parseInt(b.count, 10)
    })),
    revenueByService: revenueByServiceData.map(s => ({
      name: s['service.name'],
      revenue: parseFloat(s.revenue || 0)
    })),
    peakHours: peakHoursData.map(p => ({
      hour: parseInt(p.hour, 10),
      count: parseInt(p.count, 10)
    })),
    todayRevenue,
    monthRevenue,
    totalRefund,
    totalCommission,
    revenueByPaymentMethod,
    voucherStats
  };
};

export const getRevenueList = async (filters, pagination) => {
  const { search, paymentMethod, startDate, endDate } = filters;
  const { offset, limit } = pagination;

  const invoiceWhere = {};
  const bookingWhere = {};
  // Luôn luôn chỉ lấy doanh thu SUCCESS
  const paymentWhere = { paymentStatus: "SUCCESS" };

  if (search) {
    invoiceWhere[Op.or] = [
      { invoiceCode: { [Op.like]: `%${search}%` } },
      { '$booking.customer.full_name$': { [Op.like]: `%${search}%` } },
      { '$booking.customer.phone$': { [Op.like]: `%${search}%` } }
    ];
  }

  if (paymentMethod) {
    paymentWhere.paymentMethod = paymentMethod;
  }

  if (startDate || endDate) {
    invoiceWhere.created_at = {};
    if (startDate) {
      const [y, m, d] = startDate.split('-');
      invoiceWhere.created_at[Op.gte] = new Date(y, m - 1, d, 0, 0, 0);
    }
    if (endDate) {
      const [y, m, d] = endDate.split('-');
      invoiceWhere.created_at[Op.lte] = new Date(y, m - 1, d, 23, 59, 59, 999);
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
        required: true,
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
            as: "payments",
            where: paymentWhere,
            required: true
          }
        ]
      }
    ],
    distinct: true
  });

  return result;
};

export const getRevenueStatistics = async (filters) => {
  const { startDate, endDate, groupBy } = filters;
  const invoiceWhere = {};
  
  if (startDate || endDate) {
    invoiceWhere.created_at = {};
    if (startDate) {
      invoiceWhere.created_at[Op.gte] = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      invoiceWhere.created_at[Op.lte] = end;
    }
  }

  // GROUP BY Day / Week / Month based on PostgreSQL syntax
  let dateTruncString = 'day';
  if (groupBy === 'week') dateTruncString = 'week';
  if (groupBy === 'month') dateTruncString = 'month';
  if (groupBy === 'year') dateTruncString = 'year';

  const groupField = Sequelize.fn('date_trunc', dateTruncString, Sequelize.col('Invoice.created_at'));

  const statistics = await Invoice.findAll({
    where: invoiceWhere,
    include: [
      {
        model: Booking,
        as: "booking",
        required: true,
        attributes: [],
      }
    ],
    attributes: [
      [groupField, 'date'],
      [Sequelize.fn('COUNT', Sequelize.col('Invoice.id')), 'totalInvoices'],
      [Sequelize.fn('SUM', Sequelize.col('Invoice.total_amount')), 'totalRevenue']
    ],
    group: [groupField],
    order: [[groupField, 'ASC']],
    raw: true,
  });

  return statistics;
};

export const getBarberIncomes = async (filters) => {
  const { startDate, endDate, barberId } = filters;

  const standardCutService = await Service.findOne({
    where: { name: 'Cắt tóc nam' },
    attributes: ['price', 'commissionRate'],
    raw: true
  });
  const baseCutPrice = parseFloat(standardCutService?.price) || 120000;
  const baseCutRate = parseFloat(standardCutService?.commissionRate) || 60;

  const whereClause = {
    status: 'COMPLETED'
  };

  const bookingWhere = {
    status: 'COMPLETED'
  };

  if (startDate || endDate) {
    bookingWhere.bookingDate = {};
    if (startDate) {
      bookingWhere.bookingDate[Op.gte] = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      bookingWhere.bookingDate[Op.lte] = end;
    }
  }

  const barberWhere = barberId ? { id: barberId } : {};

  const bookingServices = await BookingService.findAll({
    where: whereClause,
    include: [
      {
        model: Booking,
        as: 'booking',
        where: bookingWhere,
        required: true,
        attributes: ['id']
      },
      {
        model: Service,
        as: 'service',
        attributes: ['id', 'name', 'commissionRate'],
        required: true,
        where: {
          [Op.or]: [
            { is_spa: false },
            {
              [Op.and]: [
                { name: { [Op.iLike]: '%combo%' } },
                { name: { [Op.iLike]: '%cắt%' } }
              ]
            }
          ]
        }
      },
      {
        model: Employee,
        as: 'employee',
        required: true,
        include: [
          {
            model: Barber,
            as: 'barber',
            where: barberWhere,
            required: true,
            attributes: ['id']
          },
          {
            model: User,
            as: 'user',
            attributes: ['fullName']
          }
        ]
      }
    ],
    attributes: [
      'servicePrice'
    ],
    raw: true,
    nest: true
  });

  const incomeMap = {};

  bookingServices.forEach(bs => {
    const bId = bs.employee?.barber?.id;
    if (!bId) return;

    if (!incomeMap[bId]) {
      incomeMap[bId] = {
        barberId: bId,
        barberName: bs.employee?.user?.fullName || 'Unknown',
        bookingIds: new Set(),
        completedServicesCount: 0,
        totalRevenue: 0,
        totalCommission: 0,
      };
    }

    const price = parseFloat(bs.servicePrice) || 0;
    const rate = parseFloat(bs.service?.commissionRate) || 0;
    const serviceName = bs.service?.name?.toLowerCase() || '';
    
    let commission = 0;

    if (serviceName.includes('combo') && serviceName.includes('cắt')) {
      commission = (baseCutPrice * baseCutRate) / 100;
    } else {
      commission = (price * rate) / 100;
    }

    incomeMap[bId].bookingIds.add(bs.booking.id);
    incomeMap[bId].totalRevenue += price; 
    incomeMap[bId].totalCommission += commission;
  });

  return Object.values(incomeMap).map(inc => {
    inc.completedServicesCount = inc.bookingIds.size;
    delete inc.bookingIds;
    return inc;
  }).sort((a, b) => b.totalCommission - a.totalCommission);
};

export const getBarberIncomeDetails = async (barberId, filters) => {
  const { startDate, endDate, page = 1, limit = 10 } = filters;
  const offset = (page - 1) * limit;

  const standardCutService = await Service.findOne({
    where: { name: 'Cắt tóc nam' },
    attributes: ['price', 'commissionRate'],
    raw: true
  });
  const baseCutPrice = parseFloat(standardCutService?.price) || 120000;
  const baseCutRate = parseFloat(standardCutService?.commissionRate) || 60;

  const whereClause = {
    status: 'COMPLETED'
  };
  
  const bookingWhere = {
    status: 'COMPLETED'
  };

  if (startDate || endDate) {
    bookingWhere.bookingDate = {};
    if (startDate) {
      bookingWhere.bookingDate[Op.gte] = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      bookingWhere.bookingDate[Op.lte] = end;
    }
  }

  const { rows } = await BookingService.findAndCountAll({
    where: whereClause,
    order: [[{ model: Booking, as: 'booking' }, 'bookingDate', 'DESC']],
    include: [
      {
        model: Booking,
        as: 'booking',
        where: bookingWhere,
        required: true,
        attributes: ['id', 'bookingCode', 'bookingDate', 'startTime', 'endTime']
      },
      {
        model: Service,
        as: 'service',
        attributes: ['id', 'name', 'commissionRate'],
        required: true,
        where: {
          [Op.or]: [
            { is_spa: false },
            {
              [Op.and]: [
                { name: { [Op.iLike]: '%combo%' } },
                { name: { [Op.iLike]: '%cắt%' } }
              ]
            }
          ]
        }
      },
      {
        model: Employee,
        as: 'employee',
        required: true,
        attributes: ['id'],
        include: [
          {
            model: Barber,
            as: 'barber',
            where: { id: barberId },
            required: true,
            attributes: ['id']
          }
        ]
      }
    ]
  });

  const grouped = [];
  const map = new Map();

  rows.forEach(bs => {
    const booking = bs.booking;
    const bCode = booking.bookingCode;
    
    if (!map.has(bCode)) {
      let finalCompletedAt = bs.completedAt;
      if (!finalCompletedAt && booking.bookingDate) {
        let bDateStr = booking.bookingDate;
        if (bDateStr instanceof Date) {
          bDateStr = bDateStr.toISOString().split('T')[0];
        } else if (typeof bDateStr === 'string' && bDateStr.includes('T')) {
          bDateStr = bDateStr.split('T')[0];
        }
        const timePart = booking.endTime || '00:00:00';
        finalCompletedAt = new Date(`${bDateStr}T${timePart}`);
      }

      const newGroup = {
        id: bs.id,
        bookingCode: bCode,
        serviceName: [],
        completedAt: finalCompletedAt,
        servicePrice: [],
        commissionRate: [],
        commissionAmount: []
      };
      map.set(bCode, newGroup);
      grouped.push(newGroup);
    }

    const group = map.get(bCode);
    const price = parseFloat(bs.servicePrice) || 0;
    const rate = parseFloat(bs.service.commissionRate) || 0;
    const serviceName = bs.service.name.toLowerCase();
    
    let commission = 0;
    let displayRate = rate;

    if (serviceName.includes('combo') && serviceName.includes('cắt')) {
      commission = (baseCutPrice * baseCutRate) / 100;
      displayRate = baseCutRate;
    } else {
      commission = (price * rate) / 100;
    }

    group.serviceName.push(bs.service.name);
    group.servicePrice.push(price);
    group.commissionRate.push(displayRate);
    group.commissionAmount.push(commission);
  });

  const totalItems = grouped.length;
  const paginatedRows = grouped.slice(offset, offset + limit);

  return {
    rows: paginatedRows,
    count: totalItems
  };
};
