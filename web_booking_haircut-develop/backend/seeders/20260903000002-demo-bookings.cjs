'use strict';

const generateBookingCode = (dateObj) => {
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const yyyy = dateObj.getFullYear();
  const random4 = Math.floor(1000 + Math.random() * 9000);
  return `VFB-${dd}${mm}${yyyy}-${random4}`;
};

const randomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

const randomTime = () => {
  const hours = [8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19];
  const hour = hours[Math.floor(Math.random() * hours.length)];
  const minute = Math.random() > 0.5 ? '00' : '30';
  return `${String(hour).padStart(2, '0')}:${minute}:00`;
};

const addMinutesToTime = (timeStr, minutes) => {
  const [h, m, s] = timeStr.split(':').map(Number);
  const totalMin = h * 60 + m + minutes;
  let newH = Math.floor(totalMin / 60);
  let newM = totalMin % 60;
  if (newH >= 24) {
    newH = 23;
    newM = 59;
  }
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}:00`;
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const [customers] = await queryInterface.sequelize.query(`SELECT id, full_name, phone FROM users WHERE role = 'CUSTOMER'`);
    const [barbers] = await queryInterface.sequelize.query(`SELECT id, employee_id FROM barbers`);
    const [services] = await queryInterface.sequelize.query(`SELECT id, price, duration_minutes as duration FROM services WHERE status = 'ACTIVE'`);
    const [vouchers] = await queryInterface.sequelize.query(`SELECT id, discount_value, min_order_amount, max_discount_amount, discount_type FROM vouchers WHERE status = 'ACTIVE'`);

    if (!customers.length || !barbers.length || !services.length) {
      console.log('Missing data to generate bookings');
      return;
    }

    const startDate = new Date('2026-05-01T00:00:00Z');
    const endDate = new Date('2026-09-02T23:59:59Z');
    
    // We want to generate around 500 bookings
    const bookings = [];
    const bookingServices = [];
    const bookingLogs = [];
    const now = new Date();

    const [existingCodesResult] = await queryInterface.sequelize.query(`SELECT booking_code FROM bookings`);
    const usedCodes = new Set(existingCodesResult.map(r => r.booking_code));

    for (let i = 0; i < 500; i++) {
      const bDate = randomDate(startDate, endDate);
      
      let code = generateBookingCode(bDate);
      while (usedCodes.has(code)) {
        code = generateBookingCode(bDate);
      }
      usedCodes.add(code);

      const customer = customers[Math.floor(Math.random() * customers.length)];
      const barber = barbers[Math.floor(Math.random() * barbers.length)];
      
      // Select 1 to 3 services
      const numServices = Math.floor(Math.random() * 3) + 1;
      const selectedServices = [];
      let totalAmount = 0;
      let totalDuration = 0;
      
      const shuffledServices = [...services].sort(() => 0.5 - Math.random());
      for (let j = 0; j < numServices; j++) {
        const srv = shuffledServices[j];
        selectedServices.push(srv);
        totalAmount += parseFloat(srv.price);
        totalDuration += parseInt(srv.duration);
      }

      // Apply voucher
      let appliedVoucherId = null;
      let discountAmount = 0;
      if (vouchers.length > 0 && Math.random() < 0.3) {
        const v = vouchers[Math.floor(Math.random() * vouchers.length)];
        const minOrder = v.min_order_amount ? parseFloat(v.min_order_amount) : 0;
        if (totalAmount >= minOrder) {
          appliedVoucherId = v.id;
          if (v.discount_type === 'PERCENT') {
             discountAmount = (totalAmount * parseFloat(v.discount_value)) / 100;
          } else {
             discountAmount = parseFloat(v.discount_value);
          }
          if (v.max_discount_amount && discountAmount > parseFloat(v.max_discount_amount)) {
            discountAmount = parseFloat(v.max_discount_amount);
          }
        }
      }

      const finalAmount = Math.max(0, totalAmount - discountAmount);
      const depositAmount = finalAmount > 0 ? (finalAmount * 0.3) : 0;

      const startTimeStr = randomTime();
      const endTimeStr = addMinutesToTime(startTimeStr, totalDuration);

      // Determine Status
      // Mostly COMPLETED, some CANCELLED, NO_SHOW
      const rand = Math.random();
      let status = 'COMPLETED';
      let paymentStatus = 'PAID';

      if (rand > 0.98) {
        status = 'NO_SHOW';
        paymentStatus = 'CUSTOMER_NOT_PAID';
      } else if (rand > 0.91) {
        status = 'CANCELLED';
        paymentStatus = Math.random() > 0.5 ? 'REFUNDED' : 'UNPAID';
      } else if (rand > 0.86) {
        if (bDate < new Date('2026-09-01T00:00:00Z')) {
           status = 'COMPLETED'; 
           paymentStatus = 'PAID';
        } else {
           status = 'CONFIRMED';
           paymentStatus = 'DEPOSITED';
        }
      } else if (rand > 0.81) {
        if (bDate < new Date('2026-09-01T00:00:00Z')) {
           status = 'COMPLETED'; 
           paymentStatus = 'PAID';
        } else {
           status = 'PENDING_CONFIRMATION';
           paymentStatus = 'UNPAID';
        }
      }

      const bookingId = i + 10000; // Offset ID to avoid conflicts if needed, but bulkInsert without ID is better. Wait, we need the ID for bookingServices.
      // So we will insert them one by one? Bulk insert with explicit ID is fine if we start from max(id) + 1.
      
      bookings.push({
        id: bookingId,
        booking_code: code,
        customer_id: customer.id,
        barber_id: barber.id,
        voucher_id: appliedVoucherId,
        customer_name: customer.full_name,
        customer_phone: customer.phone,
        booking_date: bDate.toISOString().split('T')[0],
        start_time: startTimeStr,
        end_time: endTimeStr,
        total_duration: totalDuration,
        total_amount: finalAmount, // We save final amount as total_amount. Or is total_amount the original amount? In many schemas, total_amount is after discount.
        deposit_amount: depositAmount,
        status: status,
        payment_status: paymentStatus,
        created_at: bDate,
        updated_at: bDate
      });

      for (const srv of selectedServices) {
        let srvStatus = 'PENDING';
        if (status === 'COMPLETED') srvStatus = 'COMPLETED';
        else if (status === 'CANCELLED' || status === 'NO_SHOW') srvStatus = 'CANCELLED';
        
        bookingServices.push({
          booking_id: bookingId,
          service_id: srv.id,
          employee_id: barber.employee_id,
          service_price: srv.price,
          duration_minutes: srv.duration,
          status: srvStatus
        });
      }

      // Add basic status logs
      bookingLogs.push({
        booking_id: bookingId,
        changed_by: customer.id,
        old_status: null,
        new_status: 'PENDING_CONFIRMATION',
        change_reason: 'Customer created booking via demo',
        changed_at: bDate
      });

      if (status === 'COMPLETED') {
        bookingLogs.push({
          booking_id: bookingId,
          changed_by: customer.id,
          old_status: 'IN_PROGRESS',
          new_status: 'COMPLETED',
          change_reason: 'Demo auto complete',
          changed_at: new Date(bDate.getTime() + 2 * 3600000)
        });
      }
    }

    // Since we assigned arbitrary IDs (10000+), we need to ensure they don't clash with existing.
    // Let's dynamically find max ID.
    const [maxIdResult] = await queryInterface.sequelize.query(`SELECT MAX(id) as maxid FROM bookings`);
    let startId = parseInt(maxIdResult[0].maxid || 0, 10) + 1;

    // Adjust IDs
    const idMap = new Map();
    for (const b of bookings) {
      const oldId = b.id;
      b.id = startId++;
      idMap.set(oldId, b.id);
    }

    for (const bs of bookingServices) {
      bs.booking_id = idMap.get(bs.booking_id);
    }
    
    for (const bl of bookingLogs) {
      bl.booking_id = idMap.get(bl.booking_id);
    }

    await queryInterface.bulkInsert('bookings', bookings);
    await queryInterface.bulkInsert('booking_services', bookingServices);
    await queryInterface.bulkInsert('booking_status_logs', bookingLogs);
    
    console.log(`Inserted ${bookings.length} bookings.`);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DELETE FROM booking_status_logs WHERE change_reason LIKE '%demo%'`);
    await queryInterface.sequelize.query(`DELETE FROM booking_services WHERE booking_id IN (SELECT id FROM bookings WHERE booking_code LIKE 'VFB-%')`);
    await queryInterface.sequelize.query(`DELETE FROM bookings WHERE booking_code LIKE 'VFB-%'`);
  }
};
