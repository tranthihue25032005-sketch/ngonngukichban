'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const [customers] = await queryInterface.sequelize.query(`
      SELECT id FROM users WHERE role = 'CUSTOMER'
    `);

    const [existingWallets] = await queryInterface.sequelize.query(`
      SELECT id, customer_id FROM wallets
    `);
    
    const existingWalletSet = new Set(existingWallets.map(w => w.customer_id));

    const newWallets = [];
    let walletCounter = 1000;

    for (const customer of customers) {
      if (!existingWalletSet.has(customer.id)) {
        newWallets.push({
          id: walletCounter++,
          customer_id: customer.id,
          balance: 0,
          created_at: new Date(),
          updated_at: new Date()
        });
      }
    }

    if (newWallets.length > 0) {
      await queryInterface.bulkInsert('wallets', newWallets);
    }

    // Now let's fetch all wallets to generate some transactions
    const [allWallets] = await queryInterface.sequelize.query(`
      SELECT id, balance FROM wallets
    `);

    const transactions = [];
    const now = new Date();

    for (const w of allWallets) {
      if (Math.random() < 0.4) { // 40% of wallets have history
        // Add a topup
        const amount = Math.floor(Math.random() * 5 + 1) * 100000; // 100k - 500k
        
        transactions.push({
          wallet_id: w.id,
          amount: amount,
          type: 'TOPUP',
          status: 'COMPLETED',
          description: 'Demo topup',
          created_at: new Date(now.getTime() - Math.random() * 30 * 24 * 3600000), // Random time in last 30 days
          updated_at: new Date(now.getTime() - Math.random() * 30 * 24 * 3600000)
        });

        // Update balance query
        await queryInterface.sequelize.query(`
          UPDATE wallets SET balance = balance + ${amount} WHERE id = ${w.id}
        `);
      }
    }

    if (transactions.length > 0) {
      await queryInterface.bulkInsert('wallet_transactions', transactions);
    }

    console.log(`Initialized ${newWallets.length} new wallets and ${transactions.length} wallet transactions.`);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DELETE FROM wallet_transactions WHERE description LIKE '%demo%'`);
    // Not deleting wallets because users still exist, but we can reset balances if needed.
  }
};
