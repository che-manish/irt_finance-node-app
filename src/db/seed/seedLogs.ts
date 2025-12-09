import { db } from '../../config/database';
import { apiLogs, activityLogs, users, companies } from '../schema';
import { createId } from '@paralleldrive/cuid2';

async function seedLogs() {
  console.log('📊 Starting logs seed...');

  try {
    // Get users and company
    const existingUsers = await db.select().from(users).limit(4);
    const existingCompanies = await db.select().from(companies).limit(1);

    if (existingUsers.length === 0) {
      console.log('⚠️  No users found. Please run user seed script first.');
      return;
    }

    const adminUser = existingUsers.find(u => u.role === 'admin') || existingUsers[0];
    const accountantUser = existingUsers.find(u => u.role === 'accountant') || existingUsers[0];
    const company = existingCompanies[0];

    // Generate dummy API logs
    const apiLogData = [
      {
        userId: adminUser.id,
        method: 'POST',
        path: '/api/v1/auth/login',
        statusCode: 200,
        responseTime: 150,
        requestBody: { email: 'admin@example.com', password: '***' },
        responseBody: { success: true, data: { token: '...' } },
        queryParams: null,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        error: null,
      },
      {
        userId: adminUser.id,
        method: 'GET',
        path: '/api/v1/accounts',
        statusCode: 200,
        responseTime: 85,
        requestBody: null,
        responseBody: { success: true, data: [] },
        queryParams: { companyId: company.id },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        error: null,
      },
      {
        userId: accountantUser.id,
        method: 'POST',
        path: '/api/v1/journalEntries',
        statusCode: 201,
        responseTime: 320,
        requestBody: { voucherType: 'Journal Entry', companyId: company.id, accounts: [] },
        responseBody: { success: true, data: { id: '...' } },
        queryParams: null,
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        error: null,
      },
      {
        userId: null,
        method: 'GET',
        path: '/api/v1/accounts',
        statusCode: 401,
        responseTime: 25,
        requestBody: null,
        responseBody: { success: false, message: 'Unauthorized' },
        queryParams: null,
        ipAddress: '192.168.1.102',
        userAgent: 'PostmanRuntime/7.32.0',
        error: 'Unauthorized',
      },
      {
        userId: adminUser.id,
        method: 'PUT',
        path: '/api/v1/accounts/account_id_123',
        statusCode: 200,
        responseTime: 120,
        requestBody: { accountName: 'Updated Account Name' },
        responseBody: { success: true, data: { id: 'account_id_123' } },
        queryParams: null,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        error: null,
      },
      {
        userId: accountantUser.id,
        method: 'POST',
        path: '/api/v1/journalEntries/journal_entry_id/submit',
        statusCode: 200,
        responseTime: 450,
        requestBody: null,
        responseBody: { success: true, message: 'Journal entry submitted' },
        queryParams: null,
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        error: null,
      },
    ];

    // Generate dummy activity logs with previous/current data
    const activityLogData = [
      {
        userId: adminUser.id,
        userName: adminUser.email,
        action: 'LOGIN',
        entityType: 'User',
        entityId: adminUser.id,
        description: 'User logged in',
        previousData: null,
        currentData: { email: adminUser.email, lastLogin: new Date().toISOString() },
        changedFields: null,
        metadata: { ipAddress: '192.168.1.100', userAgent: 'Mozilla/5.0' },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      {
        userId: accountantUser.id,
        userName: accountantUser.email,
        action: 'LOGIN',
        entityType: 'User',
        entityId: accountantUser.id,
        description: 'User logged in',
        previousData: null,
        currentData: { email: accountantUser.email, lastLogin: new Date().toISOString() },
        changedFields: null,
        metadata: { ipAddress: '192.168.1.101' },
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
      {
        userId: adminUser.id,
        userName: adminUser.email,
        action: 'CREATE',
        entityType: 'Account',
        entityId: 'account_id_123',
        description: 'Created new account: Cash Account',
        previousData: null,
        currentData: {
          accountName: 'Cash Account',
          accountNumber: '1110',
          accountType: 'Bank',
          rootType: 'Asset',
          isGroup: false,
        },
        changedFields: null,
        metadata: { accountName: 'Cash Account', accountType: 'Bank' },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      {
        userId: accountantUser.id,
        userName: accountantUser.email,
        action: 'CREATE',
        entityType: 'JournalEntry',
        entityId: 'journal_entry_id_456',
        description: 'Created journal entry: Payment Entry',
        previousData: null,
        currentData: {
          title: 'Payment Entry',
          voucherType: 'Journal Entry',
          totalDebit: '5000.00',
          totalCredit: '5000.00',
          status: 'Draft',
        },
        changedFields: null,
        metadata: { voucherType: 'Journal Entry', totalDebit: 5000, totalCredit: 5000 },
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
      {
        userId: adminUser.id,
        userName: adminUser.email,
        action: 'UPDATE',
        entityType: 'Account',
        entityId: 'account_id_123',
        description: 'Updated account: Cash Account - Changed accountName',
        previousData: {
          accountName: 'Cash Account',
          accountNumber: '1110',
          accountType: 'Bank',
        },
        currentData: {
          accountName: 'Updated Cash Account',
          accountNumber: '1110',
          accountType: 'Bank',
        },
        changedFields: ['accountName'],
        metadata: { changes: { accountName: 'Updated Cash Account' } },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      {
        userId: accountantUser.id,
        userName: accountantUser.email,
        action: 'SUBMIT',
        entityType: 'JournalEntry',
        entityId: 'journal_entry_id_456',
        description: 'Submitted journal entry',
        previousData: {
          status: 'Draft',
          totalDebit: '5000.00',
          totalCredit: '5000.00',
        },
        currentData: {
          status: 'Submitted',
          totalDebit: '5000.00',
          totalCredit: '5000.00',
        },
        changedFields: ['status'],
        metadata: { status: 'Submitted' },
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
      {
        userId: adminUser.id,
        userName: adminUser.email,
        action: 'DELETE',
        entityType: 'Account',
        entityId: 'account_id_789',
        description: 'Deleted account: Old Account',
        previousData: {
          accountName: 'Old Account',
          accountNumber: '9999',
          disabled: false,
        },
        currentData: {
          accountName: 'Old Account',
          accountNumber: '9999',
          disabled: true,
        },
        changedFields: ['disabled'],
        metadata: { accountName: 'Old Account' },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      {
        userId: accountantUser.id,
        userName: accountantUser.email,
        action: 'LOGOUT',
        entityType: 'User',
        entityId: accountantUser.id,
        description: 'User logged out',
        previousData: null,
        currentData: { email: accountantUser.email },
        changedFields: null,
        metadata: null,
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
    ];

    // Insert API logs
    for (const log of apiLogData) {
      await db.insert(apiLogs).values({
        id: createId(),
        ...log,
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random time in last 7 days
      });
    }
    console.log(`✅ Created ${apiLogData.length} API logs`);

    // Insert activity logs
    for (const log of activityLogData) {
      await db.insert(activityLogs).values({
        id: createId(),
        ...log,
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random time in last 7 days
      });
    }
    console.log(`✅ Created ${activityLogData.length} activity logs`);

    console.log(`\n✅ Logs seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding logs:', error);
    process.exit(1);
  }
}

seedLogs();

