import { db } from '../../config/database';
import { glEntries, companies, accounts, costCenters, fiscalYears } from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';

async function seedGLEntries() {
  console.log('📊 Starting GL entries seed...');

  try {
    // Get required data
    const existingCompanies = await db.select().from(companies).limit(1);
    const existingAccounts = await db.select().from(accounts).limit(20);
    const existingCostCenters = await db.select().from(costCenters).limit(5);
    const existingFiscalYears = await db.select().from(fiscalYears).limit(1);

    if (existingCompanies.length === 0) {
      console.log('⚠️  No companies found. Please run company seed script first.');
      return;
    }

    if (existingAccounts.length === 0) {
      console.log('⚠️  No accounts found. Please run main seed script first.');
      return;
    }

    if (existingCostCenters.length === 0) {
      console.log('⚠️  No cost centers found. Please run cost center seed script first.');
      return;
    }

    if (existingFiscalYears.length === 0) {
      console.log('⚠️  No fiscal years found. Please run fiscal year seed script first.');
      return;
    }

    const company = existingCompanies[0];
    const fiscalYear = existingFiscalYears[0];
    const costCenter = existingCostCenters[0];

    // Find specific account types
    const bankAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('bank') || 
             acc.accountName?.toLowerCase().includes('cash')
    );
    
    const receivableAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('receivable')
    );
    
    const payableAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('payable')
    );

    const incomeAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('income') ||
             acc.accountName?.toLowerCase().includes('revenue')
    );

    const expenseAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('expense') ||
             acc.accountName?.toLowerCase().includes('cost')
    );

    const defaultBank = bankAccounts[0] || existingAccounts[0];
    const defaultReceivable = receivableAccounts[0] || existingAccounts[0];
    const defaultPayable = payableAccounts[0] || existingAccounts[0];
    const defaultIncome = incomeAccounts[0] || existingAccounts[0];
    const defaultExpense = expenseAccounts[0] || existingAccounts[0];

    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Generate GL entries from various transactions
    const glEntryData = [
      // Journal Entry - Cash to Receivable
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultBank.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Journal Entry',
        voucherNo: 'JE-2024-001',
        accountCurrency: 'USD',
        debit: '5000.00',
        credit: '0.00',
        remarks: 'Journal entry - cash received',
        isCancelled: false,
      },
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultReceivable.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Journal Entry',
        voucherNo: 'JE-2024-001',
        accountCurrency: 'USD',
        debit: '0.00',
        credit: '5000.00',
        remarks: 'Journal entry - receivable cleared',
        isCancelled: false,
      },
      // Sales Invoice - Income and Receivable
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultReceivable.id,
        partyType: 'Customer',
        party: 'CUST-001',
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Sales Invoice',
        voucherNo: 'SI-2024-001',
        accountCurrency: 'USD',
        debit: '16500.00',
        credit: '0.00',
        remarks: 'Sales invoice - receivable',
        isCancelled: false,
      },
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultIncome.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Sales Invoice',
        voucherNo: 'SI-2024-001',
        accountCurrency: 'USD',
        debit: '0.00',
        credit: '15000.00',
        remarks: 'Sales invoice - income',
        isCancelled: false,
      },
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultIncome.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Sales Invoice',
        voucherNo: 'SI-2024-001',
        accountCurrency: 'USD',
        debit: '0.00',
        credit: '1500.00',
        remarks: 'Sales invoice - tax',
        isCancelled: false,
      },
      // Purchase Invoice - Expense and Payable
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultExpense.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Purchase Invoice',
        voucherNo: 'PI-2024-001',
        accountCurrency: 'USD',
        debit: '10000.00',
        credit: '0.00',
        remarks: 'Purchase invoice - expense',
        isCancelled: false,
      },
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultExpense.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Purchase Invoice',
        voucherNo: 'PI-2024-001',
        accountCurrency: 'USD',
        debit: '1000.00',
        credit: '0.00',
        remarks: 'Purchase invoice - tax',
        isCancelled: false,
      },
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultPayable.id,
        partyType: 'Supplier',
        party: 'SUP-001',
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Purchase Invoice',
        voucherNo: 'PI-2024-001',
        accountCurrency: 'USD',
        debit: '0.00',
        credit: '11000.00',
        remarks: 'Purchase invoice - payable',
        isCancelled: false,
      },
      // Payment Entry - Pay
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultBank.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Payment Entry',
        voucherNo: 'PE-2024-001',
        accountCurrency: 'USD',
        debit: '0.00',
        credit: '5000.00',
        remarks: 'Payment entry - bank paid',
        isCancelled: false,
      },
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultPayable.id,
        partyType: 'Supplier',
        party: 'SUP-001',
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Payment Entry',
        voucherNo: 'PE-2024-001',
        accountCurrency: 'USD',
        debit: '5000.00',
        credit: '0.00',
        remarks: 'Payment entry - payable cleared',
        isCancelled: false,
      },
      // Payment Entry - Receive
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultReceivable.id,
        partyType: 'Customer',
        party: 'CUST-001',
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Payment Entry',
        voucherNo: 'PE-2024-002',
        accountCurrency: 'USD',
        debit: '0.00',
        credit: '15000.00',
        remarks: 'Payment entry - receivable cleared',
        isCancelled: false,
      },
      {
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultBank.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Payment Entry',
        voucherNo: 'PE-2024-002',
        accountCurrency: 'USD',
        debit: '15000.00',
        credit: '0.00',
        remarks: 'Payment entry - bank received',
        isCancelled: false,
      },
      // Opening Entry
      {
        companyId: company.id,
        postingDate: new Date(lastMonth.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultBank.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Opening Entry',
        voucherNo: 'OP-2024-001',
        accountCurrency: 'USD',
        debit: '100000.00',
        credit: '0.00',
        remarks: 'Opening balance - cash',
        isCancelled: false,
        isOpening: 'Yes',
      },
      {
        companyId: company.id,
        postingDate: new Date(lastMonth.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        accountId: defaultIncome.id,
        costCenterId: costCenter.id,
        fiscalYear: fiscalYear.year,
        voucherType: 'Opening Entry',
        voucherNo: 'OP-2024-001',
        accountCurrency: 'USD',
        debit: '0.00',
        credit: '100000.00',
        remarks: 'Opening balance - capital',
        isCancelled: false,
        isOpening: 'Yes',
      },
    ];

    // Insert GL entries
    const createdEntries = [];
    for (const entryFields of glEntryData) {
      const [entry] = await db
        .insert(glEntries)
        .values({
          id: createId(),
          ...entryFields,
        })
        .returning();

      createdEntries.push(entry);
    }

    console.log(`✅ Created ${createdEntries.length} GL entries`);
    console.log(`   - Journal Entries: ${glEntryData.filter(e => e.voucherType === 'Journal Entry').length}`);
    console.log(`   - Sales Invoices: ${glEntryData.filter(e => e.voucherType === 'Sales Invoice').length}`);
    console.log(`   - Purchase Invoices: ${glEntryData.filter(e => e.voucherType === 'Purchase Invoice').length}`);
    console.log(`   - Payment Entries: ${glEntryData.filter(e => e.voucherType === 'Payment Entry').length}`);
    console.log(`   - Opening Entries: ${glEntryData.filter(e => e.voucherType === 'Opening Entry').length}`);
    console.log(`\n✅ GL entries seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding GL entries:', error);
    process.exit(1);
  }
}

seedGLEntries();

