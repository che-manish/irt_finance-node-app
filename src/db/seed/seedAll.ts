/**
 * Comprehensive Seed Script - Business Flow Wise
 * This script clears all existing data and seeds the database following the business workflow:
 * 1. Configuration Phase: Company → Fiscal Year → Accounts → Cost Centers → Tax Setup → Payment Setup → Finance Book
 * 2. Transaction Phase: Journal Entry → Payment Entry → Sales Invoice → Purchase Invoice → Asset
 * 3. Reporting Phase: GL Entries → Bank Reconciliation → Budget → Payment Reconciliation → Account Closing Balance → Cost Center Allocation
 * 
 * Run with: npm run db:seed
 */

import { db } from '../../config/database';
import {
  // Core tables
  companies,
  accounts,
  fiscalYears,
  costCenters,
  users,
  // Master data
  bankAccounts,
  financeBooks,
  taxCategories,
  taxRules,
  modesOfPayment,
  modeOfPaymentAccounts,
  paymentTerms,
  budgets,
  budgetDistributions,
  costCenterAllocations,
  costCenterAllocationPercentages,
  accountClosingBalances,
  salesTaxesAndChargesTemplates,
  salesTaxesAndCharges,
  purchaseTaxesAndChargesTemplates,
  purchaseTaxesAndCharges,
  // Transactions
  journalEntries,
  journalEntryAccounts,
  paymentEntries,
  paymentEntryReferences,
  salesInvoices,
  salesInvoiceItems,
  purchaseInvoices,
  purchaseInvoiceItems,
  // Assets
  assets,
  // Ledger
  glEntries,
  // Reconciliations
  bankReconciliations,
  bankReconciliationEntries,
  paymentReconciliations,
  paymentReconciliationInvoices,
  paymentReconciliationPayments,
  paymentReconciliationAllocations,
  // Logs
  activityLogs,
  apiLogs,
} from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import { accounts as accountsTable } from '../schema';

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

async function deleteTable(table: any, name: string): Promise<void> {
  try {
    await db.delete(table);
  } catch (error: any) {
    if (!error.message.includes('does not exist')) {
      console.log(`   ⚠️  Warning clearing ${name}: ${error.message}`);
    }
  }
}

async function clearAllData() {
  console.log('🗑️  Clearing all existing data...');
  
  // Delete in reverse order of dependencies (child tables first)
  // Transaction child tables
  await deleteTable(paymentReconciliationAllocations, 'payment reconciliation allocations');
  await deleteTable(paymentReconciliationPayments, 'payment reconciliation payments');
  await deleteTable(paymentReconciliationInvoices, 'payment reconciliation invoices');
  await deleteTable(paymentReconciliations, 'payment reconciliations');
  await deleteTable(bankReconciliationEntries, 'bank reconciliation entries');
  await deleteTable(bankReconciliations, 'bank reconciliations');
  await deleteTable(glEntries, 'GL entries');
  await deleteTable(purchaseInvoiceItems, 'purchase invoice items');
  await deleteTable(purchaseInvoices, 'purchase invoices');
  await deleteTable(salesInvoiceItems, 'sales invoice items');
  await deleteTable(salesInvoices, 'sales invoices');
  await deleteTable(paymentEntryReferences, 'payment entry references');
  await deleteTable(paymentEntries, 'payment entries');
  await deleteTable(journalEntryAccounts, 'journal entry accounts');
  await deleteTable(journalEntries, 'journal entries');
  await deleteTable(assets, 'assets');
  
  // Master data child tables
  await deleteTable(costCenterAllocationPercentages, 'cost center allocation percentages');
  await deleteTable(costCenterAllocations, 'cost center allocations');
  await deleteTable(budgetDistributions, 'budget distributions');
  await deleteTable(budgets, 'budgets');
  await deleteTable(accountClosingBalances, 'account closing balances');
  await deleteTable(salesTaxesAndCharges, 'sales taxes and charges');
  await deleteTable(salesTaxesAndChargesTemplates, 'sales taxes templates');
  await deleteTable(purchaseTaxesAndCharges, 'purchase taxes and charges');
  await deleteTable(purchaseTaxesAndChargesTemplates, 'purchase taxes templates');
  await deleteTable(taxRules, 'tax rules');
  await deleteTable(modeOfPaymentAccounts, 'mode of payment accounts');
  await deleteTable(modesOfPayment, 'mode of payments');
  await deleteTable(paymentTerms, 'payment terms');
  await deleteTable(bankAccounts, 'bank accounts');
  await deleteTable(financeBooks, 'finance books');
  await deleteTable(taxCategories, 'tax categories');
  
  // Core tables
  await deleteTable(accounts, 'accounts');
  await deleteTable(costCenters, 'cost centers');
  await deleteTable(fiscalYears, 'fiscal years');
  await deleteTable(users, 'users');
  await deleteTable(companies, 'companies');
  
  // Logs (optional - you may want to keep these)
  await deleteTable(activityLogs, 'activity logs');
  await deleteTable(apiLogs, 'API logs');
  
  console.log('✅ All data cleared successfully\n');
}

// ============================================================================
// PHASE 1: CONFIGURATION PHASE
// ============================================================================

async function seedCompanies() {
  console.log('📦 [1/12] Creating companies...');
  
  const companyData = [
    {
      name: 'Acme Corporation',
      companyName: 'Acme Corporation Ltd',
      abbr: 'ACME',
      defaultCurrency: 'USD',
      country: 'United States',
      isGroup: false,
    },
  ];
  
  const createdCompanies = [];
  for (const companyFields of companyData) {
    const [company] = await db
      .insert(companies)
      .values({
        id: createId(),
        ...companyFields,
      })
      .returning();
    createdCompanies.push(company);
  }
  
  console.log(`   ✅ Created ${createdCompanies.length} companies`);
  return createdCompanies;
}

async function seedUsers(companyId: string) {
  console.log('👤 [2/12] Creating users...');
  
  const defaultPassword = 'User@123';
  const hashedPassword = await bcrypt.hash(defaultPassword, 10);
  
  const userData = [
    {
      email: 'admin@example.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin' as const,
      companyId,
      isActive: true,
    },
    {
      email: 'accountant@example.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Accountant',
      role: 'accountant' as const,
      companyId,
      isActive: true,
    },
  ];
  
  const createdUsers = [];
  for (const userFields of userData) {
    try {
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, userFields.email))
        .limit(1);
      
      if (existing.length > 0) {
        const [user] = await db
          .update(users)
          .set({
            ...userFields,
            updatedAt: new Date(),
          })
          .where(eq(users.email, userFields.email))
          .returning();
        createdUsers.push(user);
      } else {
        const [user] = await db
          .insert(users)
          .values({
            id: createId(),
            ...userFields,
          })
          .returning();
        createdUsers.push(user);
      }
    } catch (error: any) {
      console.error(`   ✗ Error creating user ${userFields.email}:`, error.message);
      throw error;
    }
  }
  
  console.log(`   ✅ Processed ${createdUsers.length} users`);
  return createdUsers;
}

async function seedFiscalYears() {
  console.log('📅 [3/12] Creating fiscal years...');
  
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
  
  console.log(`   ✅ Created fiscal year: ${fiscalYear.year}`);
  return fiscalYear;
}

async function seedAccounts(companyId: string) {
  console.log('💰 [4/12] Creating chart of accounts...');
  
  // Root Groups
  const [assetsGroup] = await db
    .insert(accounts)
    .values({
      id: createId(),
      accountName: 'Assets',
      accountNumber: '1000',
      isGroup: true,
      companyId,
      rootType: 'Asset',
      reportType: 'Balance Sheet',
      accountCurrency: 'USD',
      lft: 1,
      rgt: 20,
      isActive: true,
    })
    .returning();
  
  const [liabilitiesGroup] = await db
    .insert(accounts)
    .values({
      id: createId(),
      accountName: 'Liabilities',
      accountNumber: '2000',
      isGroup: true,
      companyId,
      rootType: 'Liability',
      reportType: 'Balance Sheet',
      accountCurrency: 'USD',
      lft: 21,
      rgt: 30,
      isActive: true,
    })
    .returning();
  
  const [incomeGroup] = await db
    .insert(accounts)
    .values({
      id: createId(),
      accountName: 'Income',
      accountNumber: '4000',
      isGroup: true,
      companyId,
      rootType: 'Income',
      reportType: 'Profit and Loss',
      accountCurrency: 'USD',
      lft: 31,
      rgt: 40,
      isActive: true,
    })
    .returning();
  
  const [expenseGroup] = await db
    .insert(accounts)
    .values({
      id: createId(),
      accountName: 'Expenses',
      accountNumber: '5000',
      isGroup: true,
      companyId,
      rootType: 'Expense',
      reportType: 'Profit and Loss',
      accountCurrency: 'USD',
      lft: 41,
      rgt: 50,
      isActive: true,
    })
    .returning();
  
  // Sub-groups
  const [currentAssetsGroup] = await db
    .insert(accounts)
    .values({
      id: createId(),
      accountName: 'Current Assets',
      accountNumber: '1100',
      isGroup: true,
      companyId,
      rootType: 'Asset',
      reportType: 'Balance Sheet',
      accountCurrency: 'USD',
      parentAccountId: assetsGroup.id,
      lft: 2,
      rgt: 10,
      isActive: true,
    })
    .returning();
  
  const [fixedAssetsGroup] = await db
    .insert(accounts)
    .values({
      id: createId(),
      accountName: 'Fixed Assets',
      accountNumber: '1200',
      isGroup: true,
      companyId,
      rootType: 'Asset',
      reportType: 'Balance Sheet',
      accountCurrency: 'USD',
      parentAccountId: assetsGroup.id,
      lft: 11,
      rgt: 19,
      isActive: true,
    })
    .returning();
  
  // Individual Accounts
  const accountData = [
    // Current Assets
    { accountName: 'Cash', accountNumber: '1110', parentAccountId: currentAssetsGroup.id, accountType: 'Bank', accountCategory: 'Current Asset' },
    { accountName: 'Bank Account', accountNumber: '1111', parentAccountId: currentAssetsGroup.id, accountType: 'Bank', accountCategory: 'Current Asset' },
    { accountName: 'Accounts Receivable', accountNumber: '1120', parentAccountId: currentAssetsGroup.id, accountType: 'Receivable', accountCategory: 'Current Asset' },
    { accountName: 'Inventory', accountNumber: '1130', parentAccountId: currentAssetsGroup.id, accountType: 'Stock', accountCategory: 'Current Asset' },
    // Fixed Assets
    { accountName: 'Office Equipment', accountNumber: '1210', parentAccountId: fixedAssetsGroup.id, accountType: 'Fixed Asset', accountCategory: 'Fixed Asset' },
    { accountName: 'Accumulated Depreciation', accountNumber: '1211', parentAccountId: fixedAssetsGroup.id, accountType: 'Accumulated Depreciation', accountCategory: 'Fixed Asset' },
    // Liabilities
    { accountName: 'Accounts Payable', accountNumber: '2110', parentAccountId: liabilitiesGroup.id, accountType: 'Payable', accountCategory: 'Current Liability' },
    { accountName: 'Short Term Loans', accountNumber: '2120', parentAccountId: liabilitiesGroup.id, accountType: 'Loan', accountCategory: 'Current Liability' },
    // Income
    { accountName: 'Sales', accountNumber: '4110', parentAccountId: incomeGroup.id, accountType: 'Income Account', accountCategory: 'Income' },
    { accountName: 'Service Revenue', accountNumber: '4120', parentAccountId: incomeGroup.id, accountType: 'Income Account', accountCategory: 'Income' },
    // Expenses
    { accountName: 'Cost of Goods Sold', accountNumber: '5110', parentAccountId: expenseGroup.id, accountType: 'Expense Account', accountCategory: 'Expense' },
    { accountName: 'Salary', accountNumber: '5210', parentAccountId: expenseGroup.id, accountType: 'Expense Account', accountCategory: 'Expense' },
    { accountName: 'Rent', accountNumber: '5220', parentAccountId: expenseGroup.id, accountType: 'Expense Account', accountCategory: 'Expense' },
    { accountName: 'Utilities', accountNumber: '5230', parentAccountId: expenseGroup.id, accountType: 'Expense Account', accountCategory: 'Expense' },
  ];
  
  const createdAccounts = [];
  for (const acc of accountData) {
    const parent = acc.parentAccountId
      ? await db.select().from(accounts).where(eq(accounts.id, acc.parentAccountId)).limit(1)
      : null;
    
    const [account] = await db.insert(accounts).values({
      id: createId(),
      accountName: acc.accountName,
      accountNumber: acc.accountNumber,
      isGroup: false,
      companyId,
      rootType: parent?.[0]?.rootType || 'Asset',
      reportType: parent?.[0]?.reportType || 'Balance Sheet',
      accountCurrency: 'USD',
      parentAccountId: acc.parentAccountId,
      accountType: acc.accountType,
      accountCategory: acc.accountCategory,
      isActive: true,
    }).returning();
    createdAccounts.push(account);
  }
  
  console.log(`   ✅ Created ${4 + 2 + accountData.length} accounts (6 groups + ${accountData.length} accounts)`);
  return { assetsGroup, liabilitiesGroup, incomeGroup, expenseGroup, currentAssetsGroup, fixedAssetsGroup, allAccounts: [assetsGroup, liabilitiesGroup, incomeGroup, expenseGroup, currentAssetsGroup, fixedAssetsGroup, ...createdAccounts] };
}

async function seedCostCenters(companyId: string) {
  console.log('🏢 [5/12] Creating cost centers...');
  
  const costCenterData = [
    {
      name: 'Sales Department',
      costCenterNumber: 'CC-001',
      companyId,
      isGroup: false,
    },
    {
      name: 'IT Department',
      costCenterNumber: 'CC-002',
      companyId,
      isGroup: false,
    },
    {
      name: 'Finance Department',
      costCenterNumber: 'CC-003',
      companyId,
      isGroup: false,
    },
  ];
  
  const createdCostCenters = [];
  for (const ccFields of costCenterData) {
    const [costCenter] = await db
      .insert(costCenters)
      .values({
        id: createId(),
        ...ccFields,
      })
      .returning();
    createdCostCenters.push(costCenter);
  }
  
  console.log(`   ✅ Created ${createdCostCenters.length} cost centers`);
  return createdCostCenters;
}

async function seedTaxCategories() {
  console.log('📋 [6/12] Creating tax categories...');
  
  const [taxCategory] = await db
    .insert(taxCategories)
    .values({
      id: createId(),
      title: 'Standard Tax',
      isActive: true,
    })
    .returning();
  
  console.log(`   ✅ Created tax category: ${taxCategory.title}`);
  return taxCategory;
}

async function seedTaxRules(companyId: string, _taxCategoryId: string) {
  console.log('📋 [7/12] Creating tax rules...');
  
  const [taxRule] = await db
    .insert(taxRules)
    .values({
      id: createId(),
      companyId,
      taxType: 'Sales',
      priority: 1,
      isActive: true,
    })
    .returning();
  
  console.log(`   ✅ Created tax rule: ${taxRule.id}`);
  return taxRule;
}

async function seedTaxTemplates(companyId: string, accounts: any[]) {
  console.log('📋 [8/12] Creating tax templates...');
  
  // Find an expense account for tax account head
  const expenseAccount = accounts.find(a => a.accountName === 'Utilities') || accounts.find(a => a.accountType === 'Expense Account');
  
  if (!expenseAccount) {
    console.log('   ⚠️  No expense account found for tax templates');
    return { salesTemplate: null, purchaseTemplate: null };
  }
  
  // Sales Tax Template
  const [salesTemplate] = await db
    .insert(salesTaxesAndChargesTemplates)
    .values({
      id: createId(),
      title: 'Standard Sales Tax Template',
      companyId,
      isDefault: true,
      isActive: true,
    })
    .returning();
  
  await db.insert(salesTaxesAndCharges).values({
    id: createId(),
    salesTaxesAndChargesTemplateId: salesTemplate.id,
    chargeType: 'On Net Total',
    rowId: '1',
    accountHeadId: expenseAccount.id,
    description: 'Sales Tax',
    rate: '10.00',
    taxAmount: '0.00',
    total: '0.00',
    includedInPrintRate: false,
  });
  
  // Purchase Tax Template
  const [purchaseTemplate] = await db
    .insert(purchaseTaxesAndChargesTemplates)
    .values({
      id: createId(),
      title: 'Standard Purchase Tax Template',
      companyId,
      isDefault: true,
      isActive: true,
    })
    .returning();
  
  await db.insert(purchaseTaxesAndCharges).values({
    id: createId(),
    purchaseTaxesAndChargesTemplateId: purchaseTemplate.id,
    chargeType: 'On Net Total',
    rowId: '1',
    accountHeadId: expenseAccount.id,
    description: 'Purchase Tax',
    rate: '10.00',
    taxAmount: '0.00',
    total: '0.00',
    includedInPrintRate: false,
  });
  
  console.log(`   ✅ Created sales and purchase tax templates`);
  return { salesTemplate, purchaseTemplate };
}

async function seedPaymentTerms() {
  console.log('📋 [9/12] Creating payment terms...');
  
  const [paymentTerm] = await db
    .insert(paymentTerms)
    .values({
      id: createId(),
      paymentTermName: 'Net 30',
      invoicePortion: '100',
      dueDateBasedOn: 'Day(s) after invoice date',
      creditDays: 30,
      isActive: true,
    })
    .returning();
  
  console.log(`   ✅ Created payment term: ${paymentTerm.paymentTermName}`);
  return paymentTerm;
}

async function seedModeOfPayment(companyId: string, bankAccountId: string) {
  console.log('📋 [10/12] Creating mode of payment...');
  
  if (!bankAccountId) {
    console.log('   ⚠️  No bank account ID provided');
    return null;
  }
  
  const bankAccount = await db.select().from(bankAccounts).where(eq(bankAccounts.id, bankAccountId)).limit(1);
  if (bankAccount.length === 0 || !bankAccount[0].accountId) {
    console.log('   ⚠️  Bank account not found or has no account ID');
    return null;
  }
  
  const [modeOfPayment] = await db
    .insert(modesOfPayment)
    .values({
      id: createId(),
      modeOfPayment: 'Bank Transfer',
      enabled: true,
      type: 'Bank',
      isActive: true,
    })
    .returning();
  
  await db.insert(modeOfPaymentAccounts).values({
    id: createId(),
    modeOfPaymentId: modeOfPayment.id,
    companyId,
    defaultAccountId: bankAccount[0].accountId,
  });
  
  console.log(`   ✅ Created mode of payment: ${modeOfPayment.modeOfPayment}`);
  return modeOfPayment;
}

async function seedFinanceBook() {
  console.log('📋 [11/12] Creating finance book...');
  
  const [financeBook] = await db
    .insert(financeBooks)
    .values({
      id: createId(),
      financeBookName: 'Main Finance Book',
      isActive: true,
    })
    .returning();
  
  console.log(`   ✅ Created finance book: ${financeBook.financeBookName}`);
  return financeBook;
}

async function seedBankAccounts(companyId: string) {
  console.log('📋 [12/12] Creating bank accounts...');
  
  const bankAccountResult = await db
    .select()
    .from(accounts)
    .where(eq(accounts.accountName, 'Bank Account'))
    .limit(1);
  
  if (bankAccountResult.length > 0) {
    const [bankAccount] = await db
      .insert(bankAccounts)
      .values({
        id: createId(),
        accountName: 'Main Bank Account',
        accountId: bankAccountResult[0].id,
        companyId,
        bank: 'Main Bank',
        bankAccountNo: '123456789',
        isDefault: true,
        isActive: true,
        isCompanyAccount: true,
      })
      .returning();
    
    console.log(`   ✅ Created bank account: ${bankAccount.accountName}`);
    return bankAccount;
  }
  
  return null;
}

// ============================================================================
// PHASE 2: TRANSACTION PHASE
// ============================================================================

async function seedJournalEntries(companyId: string, accounts: any[]) {
  console.log('📝 [13/17] Creating journal entries...');
  
  const cashAccount = accounts.find(a => a.accountName === 'Cash');
  const bankAccount = accounts.find(a => a.accountName === 'Bank Account');
  const expenseAccount = accounts.find(a => a.accountName === 'Salary');
  
  if (!cashAccount || !bankAccount || !expenseAccount) {
    console.log('   ⚠️  Required accounts not found for journal entries');
    return [];
  }
  
  const today = new Date();
  const [journalEntry] = await db
    .insert(journalEntries)
    .values({
      id: createId(),
      namingSeries: 'JE-',
      voucherType: 'Journal Entry',
      companyId,
      postingDate: today.toISOString().split('T')[0],
      totalDebit: '5000.00',
      totalCredit: '5000.00',
      difference: '0.00',
      multiCurrency: false,
      status: 'Submitted',
      isActive: true,
    })
    .returning();
  
  // Journal Entry Accounts
  await db.insert(journalEntryAccounts).values({
    id: createId(),
    journalEntryId: journalEntry.id,
    accountId: expenseAccount.id,
    party: null,
    partyType: null,
    debit: '5000.00',
    credit: '0.00',
    debitInAccountCurrency: '5000.00',
    creditInAccountCurrency: '0.00',
    accountCurrency: 'USD',
    exchangeRate: '1.000000',
  });
  
  await db.insert(journalEntryAccounts).values({
    id: createId(),
    journalEntryId: journalEntry.id,
    accountId: bankAccount.id,
    party: null,
    partyType: null,
    debit: '0.00',
    credit: '5000.00',
    debitInAccountCurrency: '0.00',
    creditInAccountCurrency: '5000.00',
    accountCurrency: 'USD',
    exchangeRate: '1.000000',
  });
  
  console.log(`   ✅ Created journal entry: ${journalEntry.id}`);
  return [journalEntry];
}

async function seedPaymentEntries(companyId: string, accounts: any[], modeOfPaymentId: string) {
  console.log('💰 [14/17] Creating payment entries...');
  
  const bankAccount = accounts.find(a => a.accountName === 'Bank Account');
  const payableAccount = accounts.find(a => a.accountName === 'Accounts Payable');
  const receivableAccount = accounts.find(a => a.accountName === 'Accounts Receivable');
  
  if (!bankAccount || !payableAccount || !receivableAccount) {
    console.log('   ⚠️  Required accounts not found for payment entries');
    return [];
  }
  
  const today = new Date();
  const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  // Pay Entry
  const [payEntry] = await db
    .insert(paymentEntries)
    .values({
      id: createId(),
      namingSeries: 'PE-PAY-',
      paymentType: 'Pay',
      companyId,
      postingDate: lastWeek.toISOString().split('T')[0],
      referenceDate: lastWeek.toISOString().split('T')[0],
      referenceNo: 'INV-2024-001',
      partyType: 'Supplier',
      party: 'SUP-001',
      partyName: 'ABC Suppliers Ltd',
      modeOfPayment: modeOfPaymentId,
      bankAccount: bankAccount.id,
      paidFrom: bankAccount.id,
      paidFromAccountType: 'Bank',
      paidFromAccountCurrency: 'USD',
      paidTo: payableAccount.id,
      paidToAccountType: 'Payable',
      paidToAccountCurrency: 'USD',
      paidAmount: '5000.00',
      paidAmountAfterTax: '5000.00',
      sourceExchangeRate: '1.000000',
      targetExchangeRate: '1.000000',
      basePaidAmount: '5000.00',
      basePaidAmountAfterTax: '5000.00',
      totalAllocatedAmount: '5000.00',
      baseTotalAllocatedAmount: '5000.00',
      unallocatedAmount: '0.00',
      differenceAmount: '0.00',
      remarks: 'Payment for office supplies',
      status: 'Submitted',
      isActive: true,
    })
    .returning();
  
  await db.insert(paymentEntryReferences).values({
    id: createId(),
    paymentEntryId: payEntry.id,
    referenceDoctype: 'Purchase Invoice',
    referenceName: 'PI-2024-001',
    totalAmount: '5000.00',
    outstandingAmount: '5000.00',
    allocatedAmount: '5000.00',
    exchangeRate: '1.000000',
  });
  
  // Receive Entry
  const [receiveEntry] = await db
    .insert(paymentEntries)
    .values({
      id: createId(),
      namingSeries: 'PE-REC-',
      paymentType: 'Receive',
      companyId,
      postingDate: lastWeek.toISOString().split('T')[0],
      referenceDate: lastWeek.toISOString().split('T')[0],
      referenceNo: 'INV-2024-002',
      partyType: 'Customer',
      party: 'CUST-001',
      partyName: 'Global Trading Co',
      modeOfPayment: modeOfPaymentId,
      bankAccount: bankAccount.id,
      paidFrom: receivableAccount.id,
      paidFromAccountType: 'Receivable',
      paidFromAccountCurrency: 'USD',
      paidTo: bankAccount.id,
      paidToAccountType: 'Bank',
      paidToAccountCurrency: 'USD',
      receivedAmount: '15000.00',
      receivedAmountAfterTax: '15000.00',
      sourceExchangeRate: '1.000000',
      targetExchangeRate: '1.000000',
      baseReceivedAmount: '15000.00',
      baseReceivedAmountAfterTax: '15000.00',
      totalAllocatedAmount: '15000.00',
      baseTotalAllocatedAmount: '15000.00',
      unallocatedAmount: '0.00',
      differenceAmount: '0.00',
      remarks: 'Payment received from customer',
      status: 'Submitted',
      isActive: true,
    })
    .returning();
  
  await db.insert(paymentEntryReferences).values({
    id: createId(),
    paymentEntryId: receiveEntry.id,
    referenceDoctype: 'Sales Invoice',
    referenceName: 'SI-2024-001',
    totalAmount: '15000.00',
    outstandingAmount: '15000.00',
    allocatedAmount: '15000.00',
    exchangeRate: '1.000000',
  });
  
  console.log(`   ✅ Created 2 payment entries (Pay & Receive)`);
  return [payEntry, receiveEntry];
}

async function seedSalesInvoices(companyId: string, accounts: any[]) {
  console.log('📄 [15/17] Creating sales invoices...');
  
  const receivableAccount = accounts.find(a => a.accountName === 'Accounts Receivable');
  const incomeAccount = accounts.find(a => a.accountName === 'Sales');
  
  if (!receivableAccount || !incomeAccount) {
    console.log('   ⚠️  Required accounts not found for sales invoices');
    return [];
  }
  
  const today = new Date();
  const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  const [salesInvoice] = await db
    .insert(salesInvoices)
    .values({
      id: createId(),
      namingSeries: 'SI-',
      customer: 'CUST-001',
      customerName: 'Global Trading Co',
      companyId,
      postingDate: lastWeek.toISOString().split('T')[0],
      dueDate: nextWeek.toISOString().split('T')[0],
      currency: 'USD',
      conversionRate: '1.000000',
      debitTo: receivableAccount.id,
      partyAccountCurrency: 'USD',
      netTotal: '10000.00',
      baseNetTotal: '10000.00',
      totalTaxesAndCharges: '1000.00',
      baseTotalTaxesAndCharges: '1000.00',
      discountAmount: '0.00',
      baseDiscountAmount: '0.00',
      grandTotal: '11000.00',
      baseGrandTotal: '11000.00',
      roundingAdjustment: '0.00',
      baseRoundingAdjustment: '0.00',
      roundedTotal: '11000.00',
      baseRoundedTotal: '11000.00',
      totalAdvance: '0.00',
      baseTotalAdvance: '0.00',
      outstandingAmount: '11000.00',
      baseOutstandingAmount: '11000.00',
      paidAmount: '0.00',
      basePaidAmount: '0.00',
      writeOffAmount: '0.00',
      baseWriteOffAmount: '0.00',
      status: 'Submitted',
      isActive: true,
    })
    .returning();
  
  await db.insert(salesInvoiceItems).values({
    id: createId(),
    salesInvoiceId: salesInvoice.id,
    itemCode: 'ITEM-SALE-001',
    itemName: 'Product A',
    description: 'Product A - 10 units',
    qty: '10.000',
    uom: 'Unit',
    rate: '1000.00',
    baseRate: '1000.00',
    amount: '10000.00',
    baseAmount: '10000.00',
    discountPercentage: '0.00',
    discountAmount: '0.00',
    netRate: '1000.00',
    baseNetRate: '1000.00',
    netAmount: '10000.00',
    baseNetAmount: '10000.00',
    incomeAccount: incomeAccount.id,
  });
  
  console.log(`   ✅ Created sales invoice: ${salesInvoice.id}`);
  return [salesInvoice];
}

async function seedPurchaseInvoices(companyId: string, accounts: any[]) {
  console.log('📦 [16/17] Creating purchase invoices...');
  
  const payableAccount = accounts.find(a => a.accountName === 'Accounts Payable');
  const expenseAccount = accounts.find(a => a.accountName === 'Cost of Goods Sold');
  
  if (!payableAccount || !expenseAccount) {
    console.log('   ⚠️  Required accounts not found for purchase invoices');
    return [];
  }
  
  const today = new Date();
  const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  const [purchaseInvoice] = await db
    .insert(purchaseInvoices)
    .values({
      id: createId(),
      namingSeries: 'PI-',
      supplier: 'SUP-001',
      supplierName: 'ABC Suppliers Ltd',
      companyId,
      postingDate: lastWeek.toISOString().split('T')[0],
      dueDate: nextMonth.toISOString().split('T')[0],
      billNo: 'BILL-2024-001',
      billDate: lastWeek.toISOString().split('T')[0],
      currency: 'USD',
      conversionRate: '1.000000',
      creditTo: payableAccount.id,
      partyAccountCurrency: 'USD',
      netTotal: '8000.00',
      baseNetTotal: '8000.00',
      totalTaxesAndCharges: '800.00',
      baseTotalTaxesAndCharges: '800.00',
      discountAmount: '0.00',
      baseDiscountAmount: '0.00',
      grandTotal: '8800.00',
      baseGrandTotal: '8800.00',
      roundingAdjustment: '0.00',
      baseRoundingAdjustment: '0.00',
      roundedTotal: '8800.00',
      baseRoundedTotal: '8800.00',
      totalAdvance: '0.00',
      baseTotalAdvance: '0.00',
      outstandingAmount: '8800.00',
      baseOutstandingAmount: '8800.00',
      paidAmount: '0.00',
      basePaidAmount: '0.00',
      writeOffAmount: '0.00',
      baseWriteOffAmount: '0.00',
      remarks: 'Invoice for office supplies',
      status: 'Submitted',
      isActive: true,
    })
    .returning();
  
  await db.insert(purchaseInvoiceItems).values({
    id: createId(),
    purchaseInvoiceId: purchaseInvoice.id,
    itemCode: 'ITEM-PUR-001',
    itemName: 'Office Supplies',
    description: 'Office supplies - 20 units',
    qty: '20.000',
    uom: 'Unit',
    rate: '400.00',
    baseRate: '400.00',
    amount: '8000.00',
    baseAmount: '8000.00',
    discountPercentage: '0.00',
    discountAmount: '0.00',
    netRate: '400.00',
    baseNetRate: '400.00',
    netAmount: '8000.00',
    baseNetAmount: '8000.00',
    expenseAccount: expenseAccount.id,
  });
  
  console.log(`   ✅ Created purchase invoice: ${purchaseInvoice.id}`);
  return [purchaseInvoice];
}

async function seedAssets(companyId: string, accounts: any[], costCenterId: string) {
  console.log('🏢 [17/17] Creating assets...');
  
  const fixedAssetAccount = accounts.find(a => a.accountName === 'Office Equipment');
  
  if (!fixedAssetAccount) {
    console.log('   ⚠️  Required accounts not found for assets');
    return [];
  }
  
  const today = new Date();
  const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  const [asset] = await db
    .insert(assets)
    .values({
      id: createId(),
      namingSeries: 'AST-',
      itemCode: 'ITEM-AST-001',
      itemName: 'Laptop Computer',
      assetName: 'Dell Laptop - Office Use',
      assetCategory: 'IT Equipment',
      companyId,
      location: 'Main Office',
      status: 'Submitted',
      assetOwner: 'Company',
      costCenterId,
      purchaseDate: lastMonth.toISOString().split('T')[0],
      availableForUseDate: lastMonth.toISOString().split('T')[0],
      netPurchaseAmount: '1200.00',
      purchaseAmount: '1200.00',
      additionalAssetCost: '100.00',
      totalAssetCost: '1300.00',
      assetQuantity: 1,
      calculateDepreciation: true,
      depreciationMethod: 'Straight Line',
      frequencyOfDepreciation: 12,
      totalNumberOfDepreciations: 36,
      nextDepreciationDate: nextMonth.toISOString().split('T')[0],
      valueAfterDepreciation: '866.67',
      openingAccumulatedDepreciation: '0.00',
      openingNumberOfBookedDepreciations: 0,
      isFullyDepreciated: false,
      maintenanceRequired: true,
      remarks: 'Laptop for office staff use',
      isActive: true,
    })
    .returning();
  
  console.log(`   ✅ Created asset: ${asset.assetName}`);
  return [asset];
}

// ============================================================================
// PHASE 3: REPORTING PHASE
// ============================================================================

async function seedGLEntries(companyId: string, fiscalYear: any) {
  console.log('📊 [18/23] Creating GL entries...');
  
  const today = new Date();
  const accountsList = await db.select().from(accountsTable).limit(1);
  if (accountsList.length === 0) {
    console.log('   ⚠️  No accounts found for GL entries');
    return [];
  }
  
  const [glEntry] = await db
    .insert(glEntries)
    .values({
      id: createId(),
      postingDate: today.toISOString().split('T')[0],
      accountId: accountsList[0].id,
      partyType: null,
      party: null,
      fiscalYear: fiscalYear.year,
      companyId,
      voucherType: 'Journal Entry',
      voucherNo: 'JE-001',
      debit: '5000.00',
      credit: '0.00',
      debitInAccountCurrency: '5000.00',
      creditInAccountCurrency: '0.00',
      accountCurrency: 'USD',
      remarks: 'Manual journal entry',
      isCancelled: false,
    })
    .returning();
  
  console.log(`   ✅ Created GL entry: ${glEntry.id}`);
  return [glEntry];
}

async function seedBankReconciliation(companyId: string, bankAccountId: string) {
  console.log('🏦 [19/23] Creating bank reconciliation...');
  
  if (!bankAccountId) {
    console.log('   ⚠️  No bank account found for bank reconciliation');
    return [];
  }
  
  const bankAccount = await db.select().from(bankAccounts).where(eq(bankAccounts.id, bankAccountId)).limit(1);
  if (bankAccount.length === 0) {
    console.log('   ⚠️  Bank account not found');
    return [];
  }
  
  const accountId = bankAccount[0].accountId;
  if (!accountId) {
    console.log('   ⚠️  Bank account has no account ID');
    return [];
  }
  
  const today = new Date();
  const [bankReconciliation] = await db
    .insert(bankReconciliations)
    .values({
      id: createId(),
      companyId,
      bankAccountId: bankAccountId,
      accountId: accountId,
      fromDate: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      toDate: today.toISOString().split('T')[0],
      status: 'Draft',
      isActive: true,
    })
    .returning();
  
  await db.insert(bankReconciliationEntries).values({
    id: createId(),
    bankReconciliationId: bankReconciliation.id,
    postingDate: today.toISOString().split('T')[0],
    voucherType: 'Payment Entry',
    voucherNo: 'PE-PAY-001',
    debit: '5000.00',
    credit: '0.00',
    amount: '5000.00',
    clearanceDate: null,
    isReconciled: false,
  });
  
  console.log(`   ✅ Created bank reconciliation: ${bankReconciliation.id}`);
  return [bankReconciliation];
}

async function seedBudget(companyId: string, fiscalYearId: string, accounts: any[], costCenters: any[]) {
  console.log('💰 [20/23] Creating budget...');
  
  const expenseAccount = accounts.find(a => a.accountName === 'Salary');
  const costCenter = costCenters[0];
  
  if (!expenseAccount || !costCenter) {
    console.log('   ⚠️  Required accounts/cost centers not found for budget');
    return [];
  }
  
  const [budget] = await db
    .insert(budgets)
    .values({
      id: createId(),
      budgetAgainst: 'Cost Center',
      companyId,
      costCenterId: costCenter.id,
      accountId: expenseAccount.id,
      fromFiscalYearId: fiscalYearId,
      toFiscalYearId: fiscalYearId,
      distributionFrequency: 'Monthly',
      budgetAmount: '60000.00',
      status: 'Draft',
      isActive: true,
    })
    .returning();
  
  await db.insert(budgetDistributions).values({
    id: createId(),
    budgetId: budget.id,
    fiscalYearId: fiscalYearId,
    budgetAmount: '60000.00',
  });
  
  console.log(`   ✅ Created budget: ${budget.id}`);
  return [budget];
}

async function seedPaymentReconciliation(companyId: string, accounts: any[]) {
  console.log('💳 [21/23] Creating payment reconciliation...');
  
  const receivableAccount = accounts.find(a => a.accountName === 'Accounts Receivable');
  if (!receivableAccount) {
    console.log('   ⚠️  Required accounts not found for payment reconciliation');
    return [];
  }
  
  const today = new Date();
  const [paymentReconciliation] = await db
    .insert(paymentReconciliations)
    .values({
      id: createId(),
      companyId,
      partyType: 'Customer',
      party: 'CUST-001',
      receivablePayableAccountId: receivableAccount.id,
      fromInvoiceDate: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      toInvoiceDate: today.toISOString().split('T')[0],
      fromPaymentDate: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      toPaymentDate: today.toISOString().split('T')[0],
      status: 'Draft',
      isActive: true,
    })
    .returning();
  
  await db.insert(paymentReconciliationInvoices).values({
    id: createId(),
    paymentReconciliationId: paymentReconciliation.id,
    invoiceType: 'Sales Invoice',
    invoiceNumber: 'SI-2024-001',
    invoiceDate: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    amount: '11000.00',
    outstandingAmount: '11000.00',
  });
  
  await db.insert(paymentReconciliationPayments).values({
    id: createId(),
    paymentReconciliationId: paymentReconciliation.id,
    referenceType: 'Payment Entry',
    referenceName: 'PE-REC-001',
    postingDate: today.toISOString().split('T')[0],
    amount: '15000.00',
  });
  
  await db.insert(paymentReconciliationAllocations).values({
    id: createId(),
    paymentReconciliationId: paymentReconciliation.id,
    invoiceType: 'Sales Invoice',
    invoiceNumber: 'SI-2024-001',
    invoiceDate: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    invoiceAmount: '11000.00',
    invoiceOutstandingAmount: '11000.00',
    referenceType: 'Payment Entry',
    referenceName: 'PE-REC-001',
    allocatedAmount: '11000.00',
  });
  
  console.log(`   ✅ Created payment reconciliation: ${paymentReconciliation.id}`);
  return [paymentReconciliation];
}

async function seedAccountClosingBalance(companyId: string, _fiscalYearId: string, accounts: any[]) {
  console.log('📊 [22/23] Creating account closing balance...');
  
  const bankAccount = accounts.find(a => a.accountName === 'Bank Account');
  
  if (!bankAccount) {
    console.log('   ⚠️  Required accounts not found for account closing balance');
    return [];
  }
  
  const today = new Date();
  const [closingBalance] = await db
    .insert(accountClosingBalances)
    .values({
      id: createId(),
      companyId,
      accountId: bankAccount.id,
      closingDate: today.toISOString().split('T')[0],
      debit: '10000.00',
      credit: '0.00',
      isActive: true,
    })
    .returning();
  
  console.log(`   ✅ Created account closing balance: ${closingBalance.id}`);
  return [closingBalance];
}

async function seedCostCenterAllocation(companyId: string, costCenters: any[]) {
  console.log('🏢 [23/23] Creating cost center allocation...');
  
  if (costCenters.length < 2) {
    console.log('   ⚠️  Not enough cost centers for allocation');
    return [];
  }
  
  const [allocation] = await db
    .insert(costCenterAllocations)
    .values({
      id: createId(),
      companyId,
      mainCostCenterId: costCenters[0].id,
      validFrom: new Date().toISOString().split('T')[0],
      status: 'Draft',
      isActive: true,
    })
    .returning();
  
  await db.insert(costCenterAllocationPercentages).values({
    id: createId(),
    costCenterAllocationId: allocation.id,
    costCenterId: costCenters[1].id,
    percentage: '30.00',
  });
  
  await db.insert(costCenterAllocationPercentages).values({
    id: createId(),
    costCenterAllocationId: allocation.id,
    costCenterId: costCenters[2].id,
    percentage: '70.00',
  });
  
  console.log(`   ✅ Created cost center allocation: ${allocation.id}`);
  return [allocation];
}

// ============================================================================
// MAIN SEED FUNCTION
// ============================================================================

async function seedAll() {
  console.log('🌱 Starting comprehensive database seed (Business Flow Wise)...');
  console.log('='.repeat(70));
  console.log('');
  
  try {
    // Clear all existing data
    await clearAllData();
    
    // ========================================================================
    // PHASE 1: CONFIGURATION PHASE
    // ========================================================================
    console.log('📋 PHASE 1: CONFIGURATION PHASE');
    console.log('-'.repeat(70));
    
    const companies = await seedCompanies();
    const company1 = companies[0];
    
    const users = await seedUsers(company1.id);
    const fiscalYear = await seedFiscalYears();
    const accountsData = await seedAccounts(company1.id);
    const costCenters = await seedCostCenters(company1.id);
    const taxCategory = await seedTaxCategories();
    const taxRule = await seedTaxRules(company1.id, taxCategory.id);
    const taxTemplates = await seedTaxTemplates(company1.id, accountsData.allAccounts);
    await seedPaymentTerms();
    const bankAccount = await seedBankAccounts(company1.id);
    const modeOfPayment = await seedModeOfPayment(company1.id, bankAccount?.id || '');
    if (!modeOfPayment) {
      throw new Error('Failed to create mode of payment');
    }
    await seedFinanceBook();
    
    console.log('');
    console.log('✅ Configuration Phase Complete!');
    console.log('');
    
    // ========================================================================
    // PHASE 2: TRANSACTION PHASE
    // ========================================================================
    console.log('💼 PHASE 2: TRANSACTION PHASE');
    console.log('-'.repeat(70));
    
    const journalEntries = await seedJournalEntries(company1.id, accountsData.allAccounts);
    const paymentEntries = await seedPaymentEntries(company1.id, accountsData.allAccounts, modeOfPayment.id);
    const salesInvoices = await seedSalesInvoices(company1.id, accountsData.allAccounts);
    const purchaseInvoices = await seedPurchaseInvoices(company1.id, accountsData.allAccounts);
    const assets = await seedAssets(company1.id, accountsData.allAccounts, costCenters[0].id);
    
    console.log('');
    console.log('✅ Transaction Phase Complete!');
    console.log('');
    
    // ========================================================================
    // PHASE 3: REPORTING PHASE
    // ========================================================================
    console.log('📊 PHASE 3: REPORTING PHASE');
    console.log('-'.repeat(70));
    
    const glEntries = await seedGLEntries(company1.id, fiscalYear);
    const bankReconciliations = await seedBankReconciliation(company1.id, bankAccount?.id || '');
    const budgets = await seedBudget(company1.id, fiscalYear.id, accountsData.allAccounts, costCenters);
    const paymentReconciliations = await seedPaymentReconciliation(company1.id, accountsData.allAccounts);
    const accountClosingBalances = await seedAccountClosingBalance(company1.id, fiscalYear.id, accountsData.allAccounts);
    const costCenterAllocations = await seedCostCenterAllocation(company1.id, costCenters);
    
    console.log('');
    console.log('✅ Reporting Phase Complete!');
    console.log('');
    
    // ========================================================================
    // SUMMARY
    // ========================================================================
    console.log('='.repeat(70));
    console.log('✅ Database seeded successfully!');
    console.log('');
    console.log('📊 Summary:');
    console.log('');
    console.log('📋 Configuration Phase:');
    console.log(`   - Companies: ${companies.length}`);
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Fiscal Years: 1`);
    console.log(`   - Accounts: ${accountsData.allAccounts.length}`);
    console.log(`   - Cost Centers: ${costCenters.length}`);
    console.log(`   - Tax Categories: 1`);
    console.log(`   - Tax Rules: 1`);
    console.log(`   - Tax Templates: 2 (Sales & Purchase)`);
    console.log(`   - Payment Terms: 1`);
    console.log(`   - Mode of Payment: 1`);
    console.log(`   - Finance Books: 1`);
    console.log(`   - Bank Accounts: ${bankAccount ? 1 : 0}`);
    console.log('');
    console.log('💼 Transaction Phase:');
    console.log(`   - Journal Entries: ${journalEntries.length}`);
    console.log(`   - Payment Entries: ${paymentEntries.length}`);
    console.log(`   - Sales Invoices: ${salesInvoices.length}`);
    console.log(`   - Purchase Invoices: ${purchaseInvoices.length}`);
    console.log(`   - Assets: ${assets.length}`);
    console.log('');
    console.log('📊 Reporting Phase:');
    console.log(`   - GL Entries: ${glEntries.length}`);
    console.log(`   - Bank Reconciliations: ${bankReconciliations.length}`);
    console.log(`   - Budgets: ${budgets.length}`);
    console.log(`   - Payment Reconciliations: ${paymentReconciliations.length}`);
    console.log(`   - Account Closing Balances: ${accountClosingBalances.length}`);
    console.log(`   - Cost Center Allocations: ${costCenterAllocations.length}`);
    console.log('');
    console.log('🧪 Test with:');
    console.log(`   GET http://localhost:3000/api/v1/companies`);
    console.log(`   GET http://localhost:3000/api/v1/accounts`);
    console.log(`   GET http://localhost:3000/api/v1/journalEntries`);
    console.log(`   GET http://localhost:3000/api/v1/paymentEntries`);
    console.log(`   GET http://localhost:3000/api/v1/salesInvoices`);
    console.log(`   GET http://localhost:3000/api/v1/purchaseInvoices`);
    console.log(`   GET http://localhost:3000/api/v1/assets`);
    console.log(`   GET http://localhost:3000/api/v1/glEntries`);
    console.log('');
    console.log('🔑 Login credentials:');
    console.log(`   Email: admin@example.com`);
    console.log(`   Password: User@123`);
    console.log('');
    
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Error seeding database:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

seedAll();
