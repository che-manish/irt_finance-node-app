import { db } from '../../config/database';
import { bankAccounts, companies, accounts } from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';

async function seedBankAccounts() {
  console.log('🏦 Starting bank accounts seed...');

  try {
    // Get companies and accounts
    const existingCompanies = await db.select().from(companies).limit(1);
    const existingAccounts = await db.select().from(accounts).limit(20);

    if (existingCompanies.length === 0) {
      console.log('⚠️  No companies found. Please run company seed script first.');
      return;
    }

    if (existingAccounts.length === 0) {
      console.log('⚠️  No accounts found. Please run main seed script first.');
      return;
    }

    const company = existingCompanies[0];
    
    // Find bank accounts from chart of accounts
    const bankAccountAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('bank') || 
             acc.accountName?.toLowerCase().includes('cash') ||
             acc.accountName?.toLowerCase().includes('bank')
    );

    const defaultBankAccount = bankAccountAccounts[0] || existingAccounts[0];

    // Generate bank accounts
    const bankAccountData = [
      {
        accountName: 'Main Operating Account',
        accountId: defaultBankAccount.id,
        bank: 'Chase Bank',
        accountType: 'Checking',
        accountSubtype: 'Business Checking',
        disabled: false,
        isDefault: true,
        isCompanyAccount: true,
        companyId: company.id,
        iban: 'US64SVBKUS6S3300958879',
        branchCode: '021000021',
        bankAccountNo: '1234567890',
        mask: '****7890',
      },
      {
        accountName: 'Savings Account',
        accountId: defaultBankAccount.id,
        bank: 'Bank of America',
        accountType: 'Savings',
        accountSubtype: 'Business Savings',
        disabled: false,
        isDefault: false,
        isCompanyAccount: true,
        companyId: company.id,
        iban: 'US64BOFAUS6S3300958879',
        branchCode: '026009593',
        bankAccountNo: '9876543210',
        mask: '****3210',
      },
      {
        accountName: 'Payroll Account',
        accountId: defaultBankAccount.id,
        bank: 'Wells Fargo',
        accountType: 'Checking',
        accountSubtype: 'Payroll Account',
        disabled: false,
        isDefault: false,
        isCompanyAccount: true,
        companyId: company.id,
        iban: 'US64WFBIUS6S3300958879',
        branchCode: '121042882',
        bankAccountNo: '5555555555',
        mask: '****5555',
      },
      {
        accountName: 'Customer - Global Trading Co',
        accountId: defaultBankAccount.id,
        bank: 'Citibank',
        accountType: 'Checking',
        accountSubtype: 'Personal Checking',
        disabled: false,
        isDefault: false,
        isCompanyAccount: false,
        companyId: company.id,
        partyType: 'Customer',
        party: 'CUST-001',
        iban: 'US64CITIUS6S3300958879',
        branchCode: '021000089',
        bankAccountNo: '1111111111',
        mask: '****1111',
      },
      {
        accountName: 'Supplier - ABC Suppliers Ltd',
        accountId: defaultBankAccount.id,
        bank: 'JPMorgan Chase',
        accountType: 'Checking',
        accountSubtype: 'Business Checking',
        disabled: false,
        isDefault: false,
        isCompanyAccount: false,
        companyId: company.id,
        partyType: 'Supplier',
        party: 'SUP-001',
        iban: 'US64JPMCUS6S3300958879',
        branchCode: '021000021',
        bankAccountNo: '2222222222',
        mask: '****2222',
      },
      {
        accountName: 'Supplier - XYZ Manufacturing',
        accountId: defaultBankAccount.id,
        bank: 'HSBC Bank',
        accountType: 'Checking',
        accountSubtype: 'Business Checking',
        disabled: false,
        isDefault: false,
        isCompanyAccount: false,
        companyId: company.id,
        partyType: 'Supplier',
        party: 'SUP-002',
        iban: 'US64HSBCUS6S3300958879',
        branchCode: '021001208',
        bankAccountNo: '3333333333',
        mask: '****3333',
      },
      {
        accountName: 'Employee - John Doe',
        accountId: defaultBankAccount.id,
        bank: 'Capital One',
        accountType: 'Checking',
        accountSubtype: 'Personal Checking',
        disabled: false,
        isDefault: false,
        isCompanyAccount: false,
        companyId: company.id,
        partyType: 'Employee',
        party: 'EMP-001',
        iban: 'US64COFCUS6S3300958879',
        branchCode: '031176110',
        bankAccountNo: '4444444444',
        mask: '****4444',
      },
      {
        accountName: 'Investment Account',
        accountId: defaultBankAccount.id,
        bank: 'Goldman Sachs',
        accountType: 'Investment',
        accountSubtype: 'Money Market',
        disabled: false,
        isDefault: false,
        isCompanyAccount: true,
        companyId: company.id,
        iban: 'US64GSUS6S3300958879',
        branchCode: '021000089',
        bankAccountNo: '6666666666',
        mask: '****6666',
      },
      {
        accountName: 'Credit Card Account',
        accountId: defaultBankAccount.id,
        bank: 'American Express',
        accountType: 'Credit Card',
        accountSubtype: 'Business Credit Card',
        disabled: false,
        isDefault: false,
        isCompanyAccount: true,
        companyId: company.id,
        bankAccountNo: '1234567890123456',
        mask: '****3456',
      },
      {
        accountName: 'Foreign Currency Account',
        accountId: defaultBankAccount.id,
        bank: 'Deutsche Bank',
        accountType: 'Checking',
        accountSubtype: 'Multi-Currency Account',
        disabled: false,
        isDefault: false,
        isCompanyAccount: true,
        companyId: company.id,
        iban: 'DE89370400440532013000',
        branchCode: '50070010',
        bankAccountNo: '7777777777',
        mask: '****7777',
      },
    ];

    // Check if bank accounts already exist for this company
    const existingBankAccounts = await db
      .select()
      .from(bankAccounts)
      .where(eq(bankAccounts.companyId, company.id))
      .limit(1);

    if (existingBankAccounts.length > 0) {
      console.log(`⚠️  Bank accounts already exist for company ${company.name}. Skipping seed.`);
      process.exit(0);
    }

    // Insert bank accounts
    const createdBankAccounts = [];
    for (const bankAccountFields of bankAccountData) {
      const [bankAccount] = await db
        .insert(bankAccounts)
        .values({
          id: createId(),
          ...bankAccountFields,
        })
        .returning();

      createdBankAccounts.push(bankAccount);
    }

    console.log(`✅ Created ${createdBankAccounts.length} bank accounts for ${company.name}`);
    console.log(`   - Company Accounts: ${bankAccountData.filter(ba => ba.isCompanyAccount).length}`);
    console.log(`   - Customer Accounts: ${bankAccountData.filter(ba => ba.partyType === 'Customer').length}`);
    console.log(`   - Supplier Accounts: ${bankAccountData.filter(ba => ba.partyType === 'Supplier').length}`);
    console.log(`   - Employee Accounts: ${bankAccountData.filter(ba => ba.partyType === 'Employee').length}`);
    console.log(`   - Default Account: ${bankAccountData.filter(ba => ba.isDefault).length}`);
    console.log(`\n✅ Bank accounts seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding bank accounts:', error);
    process.exit(1);
  }
}

seedBankAccounts();

