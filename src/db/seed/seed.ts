import { db } from '../../config/database';
import { companies, accounts, fiscalYears, costCenters } from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';

async function seed() {
  console.log('🌱 Starting database seed...');

  try {
    // Clear existing data (optional - comment out if you want to keep existing data)
    console.log('🗑️  Clearing existing data...');
    // Note: Delete in reverse order of dependencies
    await db.delete(accounts);
    await db.delete(costCenters);
    await db.delete(fiscalYears);
    await db.delete(companies);

    // 1. Create Companies
    console.log('📦 Creating companies...');
    const [company1] = await db
      .insert(companies)
      .values({
        id: createId(),
        name: 'Acme Corporation',
        companyName: 'Acme Corporation Ltd',
        abbr: 'ACME',
        defaultCurrency: 'USD',
        country: 'United States',
        isGroup: false,
      })
      .returning();

    const [company2] = await db
      .insert(companies)
      .values({
        id: createId(),
        name: 'Tech Solutions Inc',
        companyName: 'Tech Solutions Incorporated',
        abbr: 'TSI',
        defaultCurrency: 'USD',
        country: 'United States',
        isGroup: false,
      })
      .returning();

    console.log(`✅ Created companies: ${company1.name}, ${company2.name}`);

    // 2. Create Fiscal Year
    console.log('📅 Creating fiscal years...');
    const currentYear = new Date().getFullYear();
    const [fiscalYear] = await db
      .insert(fiscalYears)
      .values({
        id: createId(),
        year: String(currentYear),
        yearStartDate: `${currentYear}-01-01`,
        yearEndDate: `${currentYear}-12-31`,
        isClosed: false,
        autoCreatePeriods: true,
      })
      .returning();

    console.log(`✅ Created fiscal year: ${fiscalYear.year}`);

    // 3. Create Cost Centers
    console.log('🏢 Creating cost centers...');
    const [costCenter1] = await db
      .insert(costCenters)
      .values({
        id: createId(),
        name: 'Sales Department',
        costCenterNumber: 'CC-001',
        companyId: company1.id,
        isGroup: false,
      })
      .returning();

    const [costCenter2] = await db
      .insert(costCenters)
      .values({
        id: createId(),
        name: 'IT Department',
        costCenterNumber: 'CC-002',
        companyId: company1.id,
        isGroup: false,
      })
      .returning();

    console.log(`✅ Created cost centers: ${costCenter1.name}, ${costCenter2.name}`);

    // 4. Create Chart of Accounts
    console.log('💰 Creating chart of accounts...');

    // Root Accounts (Groups)
    const [assetsGroup] = await db
      .insert(accounts)
      .values({
        id: createId(),
        accountName: 'Assets',
        accountNumber: '1000',
        isGroup: true,
        companyId: company1.id,
        rootType: 'Asset',
        reportType: 'Balance Sheet',
        accountCurrency: 'USD',
        lft: 1,
        rgt: 20,
      })
      .returning();

    const [liabilitiesGroup] = await db
      .insert(accounts)
      .values({
        id: createId(),
        accountName: 'Liabilities',
        accountNumber: '2000',
        isGroup: true,
        companyId: company1.id,
        rootType: 'Liability',
        reportType: 'Balance Sheet',
        accountCurrency: 'USD',
        lft: 21,
        rgt: 30,
      })
      .returning();

    const [incomeGroup] = await db
      .insert(accounts)
      .values({
        id: createId(),
        accountName: 'Income',
        accountNumber: '4000',
        isGroup: true,
        companyId: company1.id,
        rootType: 'Income',
        reportType: 'Profit and Loss',
        accountCurrency: 'USD',
        lft: 31,
        rgt: 40,
      })
      .returning();

    const [expenseGroup] = await db
      .insert(accounts)
      .values({
        id: createId(),
        accountName: 'Expenses',
        accountNumber: '5000',
        isGroup: true,
        companyId: company1.id,
        rootType: 'Expense',
        reportType: 'Profit and Loss',
        accountCurrency: 'USD',
        lft: 41,
        rgt: 50,
      })
      .returning();

    // Current Assets (under Assets)
    const [currentAssetsGroup] = await db
      .insert(accounts)
      .values({
        id: createId(),
        accountName: 'Current Assets',
        accountNumber: '1100',
        isGroup: true,
        companyId: company1.id,
        rootType: 'Asset',
        reportType: 'Balance Sheet',
        accountCurrency: 'USD',
        parentAccountId: assetsGroup.id,
        lft: 2,
        rgt: 10,
      })
      .returning();

    // Fixed Assets (under Assets)
    const [fixedAssetsGroup] = await db
      .insert(accounts)
      .values({
        id: createId(),
        accountName: 'Fixed Assets',
        accountNumber: '1200',
        isGroup: true,
        companyId: company1.id,
        rootType: 'Asset',
        reportType: 'Balance Sheet',
        accountCurrency: 'USD',
        parentAccountId: assetsGroup.id,
        lft: 11,
        rgt: 19,
      })
      .returning();

    // Individual Accounts
    const accountData = [
      // Current Assets
      {
        accountName: 'Cash',
        accountNumber: '1110',
        parentAccountId: currentAssetsGroup.id,
        accountType: 'Bank',
        accountCategory: 'Current Asset',
      },
      {
        accountName: 'Accounts Receivable',
        accountNumber: '1120',
        parentAccountId: currentAssetsGroup.id,
        accountType: 'Receivable',
        accountCategory: 'Current Asset',
      },
      {
        accountName: 'Inventory',
        accountNumber: '1130',
        parentAccountId: currentAssetsGroup.id,
        accountType: 'Stock',
        accountCategory: 'Current Asset',
      },
      // Fixed Assets
      {
        accountName: 'Office Equipment',
        accountNumber: '1210',
        parentAccountId: fixedAssetsGroup.id,
        accountType: 'Fixed Asset',
        accountCategory: 'Fixed Asset',
      },
      {
        accountName: 'Accumulated Depreciation',
        accountNumber: '1211',
        parentAccountId: fixedAssetsGroup.id,
        accountType: 'Accumulated Depreciation',
        accountCategory: 'Fixed Asset',
      },
      // Liabilities
      {
        accountName: 'Accounts Payable',
        accountNumber: '2110',
        parentAccountId: liabilitiesGroup.id,
        accountType: 'Payable',
        accountCategory: 'Current Liability',
      },
      {
        accountName: 'Short Term Loans',
        accountNumber: '2120',
        parentAccountId: liabilitiesGroup.id,
        accountType: 'Loan',
        accountCategory: 'Current Liability',
      },
      // Income
      {
        accountName: 'Sales',
        accountNumber: '4110',
        parentAccountId: incomeGroup.id,
        accountType: 'Income Account',
        accountCategory: 'Income',
      },
      {
        accountName: 'Service Revenue',
        accountNumber: '4120',
        parentAccountId: incomeGroup.id,
        accountType: 'Income Account',
        accountCategory: 'Income',
      },
      // Expenses
      {
        accountName: 'Cost of Goods Sold',
        accountNumber: '5110',
        parentAccountId: expenseGroup.id,
        accountType: 'Expense Account',
        accountCategory: 'Expense',
      },
      {
        accountName: 'Salary',
        accountNumber: '5210',
        parentAccountId: expenseGroup.id,
        accountType: 'Expense Account',
        accountCategory: 'Expense',
      },
      {
        accountName: 'Rent',
        accountNumber: '5220',
        parentAccountId: expenseGroup.id,
        accountType: 'Expense Account',
        accountCategory: 'Expense',
      },
      {
        accountName: 'Utilities',
        accountNumber: '5230',
        parentAccountId: expenseGroup.id,
        accountType: 'Expense Account',
        accountCategory: 'Expense',
      },
    ];

    for (const acc of accountData) {
      const parent = acc.parentAccountId
        ? await db.select().from(accounts).where(eq(accounts.id, acc.parentAccountId)).limit(1)
        : null;

      await db.insert(accounts).values({
        id: createId(),
        accountName: acc.accountName,
        accountNumber: acc.accountNumber,
        isGroup: false,
        companyId: company1.id,
        rootType: parent?.[0]?.rootType || 'Asset',
        reportType: parent?.[0]?.reportType || 'Balance Sheet',
        accountCurrency: 'USD',
        parentAccountId: acc.parentAccountId,
        accountType: acc.accountType,
        accountCategory: acc.accountCategory,
      });
    }

    console.log(`✅ Created ${accountData.length} accounts`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📊 Summary:');
    console.log(`   - Companies: 2`);
    console.log(`   - Fiscal Years: 1`);
    console.log(`   - Cost Centers: 2`);
    console.log(`   - Accounts: ${4 + accountData.length} (4 groups + ${accountData.length} accounts)`);
    console.log(`\n🧪 Test with:`);
    console.log(`   GET http://localhost:3000/api/v1/accounts`);
    console.log(`   GET http://localhost:3000/api/v1/accounts/tree?companyId=${company1.id}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seed();

