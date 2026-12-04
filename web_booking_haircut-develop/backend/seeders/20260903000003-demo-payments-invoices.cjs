'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const [bookings] = await queryInterface.sequelize.query(`
      SELECT b.id, b.total_amount, b.status, b.payment_status, b.created_at, b.booking_code
      FROM bookings b
      WHERE b.booking_code LIKE 'VFB-%' 
        AND b.id NOT IN (SELECT booking_id FROM invoices)
        AND b.id NOT IN (SELECT booking_id FROM payments)
    `);

    const [bookingServices] = await queryInterface.sequelize.query(`
      SELECT bs.id, bs.booking_id, bs.service_price, s.name as service_name
      FROM booking_services bs
      JOIN services s ON bs.service_id = s.id
    `);

    // Map booking services
    const bsMap = new Map();
    for (const bs of bookingServices) {
      if (!bsMap.has(bs.booking_id)) {
        bsMap.set(bs.booking_id, []);
      }
      bsMap.get(bs.booking_id).push(bs);
    }

    const invoices = [];
    const invoiceDetails = [];
    const payments = [];
    
    // We need to fetch receptionist id for invoice
    const [receptionists] = await queryInterface.sequelize.query(`
      SELECT e.id 
      FROM employees e
      JOIN users u ON e.user_id = u.id
      WHERE u.role = 'RECEPTIONIST' LIMIT 1
    `);
    const receptionistId = receptionists.length > 0 ? receptionists[0].id : null;

    let invoiceCounter = 1000; // starting id/code

    for (const b of bookings) {
      if (b.status === 'COMPLETED') {
        const invId = invoiceCounter++;
        const invCode = `INV-${b.booking_code.split('-')[1]}-${invId}`;
        
        invoices.push({
          id: invId,
          invoice_code: invCode,
          booking_id: b.id,
          receptionist_id: receptionistId,
          voucher_discount: 0,
          subtotal: b.total_amount,
          discount_amount: 0,
          total_amount: b.total_amount,
          note: 'Demo auto generated invoice',
          created_at: b.created_at
        });

        const bSrvs = bsMap.get(b.id) || [];
        for (const srv of bSrvs) {
          invoiceDetails.push({
            invoice_id: invId,
            booking_service_id: srv.id,
            service_name: srv.service_name,
            service_price: srv.service_price,
            quantity: 1,
            total_price: srv.service_price
          });
        }
      }

      // Generate Payments
      if (b.payment_status === 'PAID') {
        payments.push({
          booking_id: b.id,
          payment_method: Math.random() > 0.5 ? 'CASH' : 'BANK_TRANSFER',
          amount: b.total_amount,
          transaction_code: 'TXN-' + Math.floor(Math.random() * 1000000),
          payment_status: 'SUCCESS',
          paid_at: b.created_at,
          created_at: b.created_at
        });
      } else if (b.payment_status === 'REFUNDED') {
        payments.push({
          booking_id: b.id,
          payment_method: 'BANK_TRANSFER',
          amount: b.total_amount,
          transaction_code: 'TXN-' + Math.floor(Math.random() * 1000000),
          payment_status: 'REFUNDED',
          paid_at: b.created_at,
          refund_amount: b.total_amount,
          refund_status: 'SUCCESS',
          refunded_at: b.created_at,
          created_at: b.created_at
        });
      } else if (b.payment_status === 'DEPOSITED') {
        // Just a partial payment
        payments.push({
          booking_id: b.id,
          payment_method: 'MOMO',
          amount: b.total_amount * 0.3, // 30%
          transaction_code: 'TXN-' + Math.floor(Math.random() * 1000000),
          payment_status: 'SUCCESS',
          paid_at: b.created_at,
          created_at: b.created_at
        });
      }
    }

    // Dynamic IDs for invoices
    const [maxInvIdResult] = await queryInterface.sequelize.query(`SELECT MAX(id) as maxid FROM invoices`);
    let startInvId = parseInt(maxInvIdResult[0].maxid || 0, 10) + 1;
    const invIdMap = new Map();
    
    for (const inv of invoices) {
      const oldId = inv.id;
      inv.id = startInvId++;
      invIdMap.set(oldId, inv.id);
    }

    for (const detail of invoiceDetails) {
      detail.invoice_id = invIdMap.get(detail.invoice_id);
    }

    if (invoices.length > 0) {
      await queryInterface.bulkInsert('invoices', invoices);
      await queryInterface.bulkInsert('invoice_details', invoiceDetails);
    }
    
    if (payments.length > 0) {
      await queryInterface.bulkInsert('payments', payments);
    }

    console.log(`Inserted ${invoices.length} invoices and ${payments.length} payments.`);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DELETE FROM payments WHERE booking_id IN (SELECT id FROM bookings WHERE booking_code LIKE 'VFB-%')`);
    await queryInterface.sequelize.query(`DELETE FROM invoice_details WHERE invoice_id IN (SELECT id FROM invoices WHERE note LIKE '%demo%')`);
    await queryInterface.sequelize.query(`DELETE FROM invoices WHERE note LIKE '%demo%'`);
  }
};
