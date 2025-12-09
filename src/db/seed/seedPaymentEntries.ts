import { db } from '../../config/database';
import { paymentEntries, paymentEntryReferences, companies, accounts } from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';

async function seedPaymentEntries() {
  console.log('💰 Starting payment entries seed...');

  try {
    // Get company and accounts
    const existingCompanies = await db.select().from(companies).limit(1);
    const existingAccounts = await db.select().from(accounts).limit(20);

    if (existingCompanies.length === 0) {
      console.log('⚠️  No companies found. Please run the main seed script first.');
      return;
    }

    if (existingAccounts.length === 0) {
      console.log('⚠️  No accounts found. Please run the main seed script first.');
      return;
    }

    const company = existingCompanies[0];
    
    // Find bank accounts for paidFrom/paidTo
    const bankAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('bank') || 
             acc.accountName?.toLowerCase().includes('cash') ||
             acc.accountName?.toLowerCase().includes('bank')
    );
    
    // Find receivable/payable accounts
    const receivableAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('receivable')
    );
    
    const payableAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('payable')
    );

    // Use first bank account or first account as fallback
    const defaultBankAccount = bankAccounts[0] || existingAccounts[0];
    const defaultReceivable = receivableAccounts[0] || existingAccounts[0];
    const defaultPayable = payableAccounts[0] || existingAccounts[0];

    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Generate payment entries
    const paymentEntryData = [
      // Pay entries (outgoing payments)
      {
        namingSeries: 'PE-PAY-',
        paymentType: 'Pay' as const,
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceNo: 'INV-2024-001',
        partyType: 'Supplier',
        party: 'SUP-001',
        partyName: 'ABC Suppliers Ltd',
        modeOfPayment: 'Bank Transfer',
        bankAccount: defaultBankAccount.id,
        paidFrom: defaultBankAccount.id,
        paidFromAccountType: 'Bank',
        paidFromAccountCurrency: 'USD',
        paidTo: defaultPayable.id,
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
        remarks: 'Payment for office supplies invoice',
        status: 'Submitted',
        isActive: true,
        references: [
          {
            referenceDoctype: 'Purchase Invoice',
            referenceName: 'PI-2024-001',
            totalAmount: '5000.00',
            outstandingAmount: '5000.00',
            allocatedAmount: '5000.00',
            exchangeRate: '1.000000',
          },
        ],
      },
      {
        namingSeries: 'PE-PAY-',
        paymentType: 'Pay' as const,
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceNo: 'INV-2024-002',
        partyType: 'Supplier',
        party: 'SUP-002',
        partyName: 'XYZ Manufacturing Inc',
        modeOfPayment: 'Cheque',
        bankAccount: defaultBankAccount.id,
        paidFrom: defaultBankAccount.id,
        paidFromAccountType: 'Bank',
        paidFromAccountCurrency: 'USD',
        paidTo: defaultPayable.id,
        paidToAccountType: 'Payable',
        paidToAccountCurrency: 'USD',
        paidAmount: '12000.00',
        paidAmountAfterTax: '12000.00',
        sourceExchangeRate: '1.000000',
        targetExchangeRate: '1.000000',
        basePaidAmount: '12000.00',
        basePaidAmountAfterTax: '12000.00',
        totalAllocatedAmount: '12000.00',
        baseTotalAllocatedAmount: '12000.00',
        unallocatedAmount: '0.00',
        differenceAmount: '0.00',
        remarks: 'Monthly rent payment',
        status: 'Draft',
        isActive: true,
      },
      // Receive entries (incoming payments)
      {
        namingSeries: 'PE-REC-',
        paymentType: 'Receive' as const,
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceNo: 'INV-2024-003',
        partyType: 'Customer',
        party: 'CUST-001',
        partyName: 'Global Trading Co',
        modeOfPayment: 'Bank Transfer',
        bankAccount: defaultBankAccount.id,
        paidFrom: defaultReceivable.id,
        paidFromAccountType: 'Receivable',
        paidFromAccountCurrency: 'USD',
        paidTo: defaultBankAccount.id,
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
        remarks: 'Payment received for services rendered',
        status: 'Submitted',
        isActive: true,
        references: [
          {
            referenceDoctype: 'Sales Invoice',
            referenceName: 'SI-2024-001',
            totalAmount: '15000.00',
            outstandingAmount: '15000.00',
            allocatedAmount: '15000.00',
            exchangeRate: '1.000000',
          },
        ],
      },
      {
        namingSeries: 'PE-REC-',
        paymentType: 'Receive' as const,
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceNo: 'INV-2024-004',
        partyType: 'Customer',
        party: 'CUST-002',
        partyName: 'Tech Solutions LLC',
        modeOfPayment: 'Credit Card',
        bankAccount: defaultBankAccount.id,
        paidFrom: defaultReceivable.id,
        paidFromAccountType: 'Receivable',
        paidFromAccountCurrency: 'USD',
        paidTo: defaultBankAccount.id,
        paidToAccountType: 'Bank',
        paidToAccountCurrency: 'USD',
        receivedAmount: '8500.00',
        receivedAmountAfterTax: '8500.00',
        sourceExchangeRate: '1.000000',
        targetExchangeRate: '1.000000',
        baseReceivedAmount: '8500.00',
        baseReceivedAmountAfterTax: '8500.00',
        totalAllocatedAmount: '8500.00',
        baseTotalAllocatedAmount: '8500.00',
        unallocatedAmount: '0.00',
        differenceAmount: '0.00',
        remarks: 'Partial payment received',
        status: 'Draft',
        isActive: true,
      },
      // Internal Transfer entries
      {
        namingSeries: 'PE-INT-',
        paymentType: 'Internal Transfer' as const,
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceNo: 'TRF-2024-001',
        modeOfPayment: 'Bank Transfer',
        bankAccount: defaultBankAccount.id,
        paidFrom: defaultBankAccount.id,
        paidFromAccountType: 'Bank',
        paidFromAccountCurrency: 'USD',
        paidTo: bankAccounts[1]?.id || defaultBankAccount.id,
        paidToAccountType: 'Bank',
        paidToAccountCurrency: 'USD',
        paidAmount: '3000.00',
        paidAmountAfterTax: '3000.00',
        receivedAmount: '3000.00',
        receivedAmountAfterTax: '3000.00',
        sourceExchangeRate: '1.000000',
        targetExchangeRate: '1.000000',
        basePaidAmount: '3000.00',
        basePaidAmountAfterTax: '3000.00',
        baseReceivedAmount: '3000.00',
        baseReceivedAmountAfterTax: '3000.00',
        totalAllocatedAmount: '0.00',
        baseTotalAllocatedAmount: '0.00',
        unallocatedAmount: '0.00',
        differenceAmount: '0.00',
        remarks: 'Transfer between bank accounts',
        status: 'Submitted',
        isActive: true,
      },
      {
        namingSeries: 'PE-INT-',
        paymentType: 'Internal Transfer' as const,
        companyId: company.id,
        postingDate: new Date(lastMonth.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        referenceNo: 'TRF-2024-002',
        modeOfPayment: 'Bank Transfer',
        bankAccount: defaultBankAccount.id,
        paidFrom: defaultBankAccount.id,
        paidFromAccountType: 'Bank',
        paidFromAccountCurrency: 'USD',
        paidTo: bankAccounts[1]?.id || defaultBankAccount.id,
        paidToAccountType: 'Bank',
        paidToAccountCurrency: 'USD',
        paidAmount: '7500.00',
        paidAmountAfterTax: '7500.00',
        receivedAmount: '7500.00',
        receivedAmountAfterTax: '7500.00',
        sourceExchangeRate: '1.000000',
        targetExchangeRate: '1.000000',
        basePaidAmount: '7500.00',
        basePaidAmountAfterTax: '7500.00',
        baseReceivedAmount: '7500.00',
        baseReceivedAmountAfterTax: '7500.00',
        totalAllocatedAmount: '0.00',
        baseTotalAllocatedAmount: '0.00',
        unallocatedAmount: '0.00',
        differenceAmount: '0.00',
        remarks: 'Monthly account rebalancing',
        status: 'Cancelled',
        isActive: true,
      },
    ];

    // Insert payment entries
    const createdEntries = [];
    for (const entryData of paymentEntryData) {
      const { references, ...entryFields } = entryData;
      
      const [entry] = await db
        .insert(paymentEntries)
        .values({
          id: createId(),
          ...entryFields,
        })
        .returning();

      // Insert references if provided
      if (references && references.length > 0) {
        const referenceData = references.map((ref: any) => ({
          id: createId(),
          paymentEntryId: entry.id,
          referenceDoctype: ref.referenceDoctype,
          referenceName: ref.referenceName,
          dueDate: ref.dueDate ? new Date(ref.dueDate).toISOString().split('T')[0] : null,
          billNo: ref.billNo || null,
          totalAmount: ref.totalAmount || '0',
          outstandingAmount: ref.outstandingAmount || '0',
          allocatedAmount: ref.allocatedAmount || '0',
          exchangeRate: ref.exchangeRate || '1.000000',
          exchangeGainLoss: ref.exchangeGainLoss || '0',
          accountId: ref.accountId || null,
          accountType: ref.accountType || null,
          paymentTerm: ref.paymentTerm || null,
          paymentRequest: ref.paymentRequest || null,
          advanceVoucherType: ref.advanceVoucherType || null,
          advanceVoucherNo: ref.advanceVoucherNo || null,
        }));

        await db.insert(paymentEntryReferences).values(referenceData);
      }

      createdEntries.push(entry);
    }

    console.log(`✅ Created ${createdEntries.length} payment entries`);
    console.log(`   - Pay entries: ${paymentEntryData.filter(e => e.paymentType === 'Pay').length}`);
    console.log(`   - Receive entries: ${paymentEntryData.filter(e => e.paymentType === 'Receive').length}`);
    console.log(`   - Internal Transfer entries: ${paymentEntryData.filter(e => e.paymentType === 'Internal Transfer').length}`);
    console.log(`   - With references: ${paymentEntryData.filter(e => e.references && e.references.length > 0).length}`);

    console.log(`\n✅ Payment entries seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding payment entries:', error);
    process.exit(1);
  }
}

seedPaymentEntries();

