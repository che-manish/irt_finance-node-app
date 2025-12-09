import { db } from '../../config/database';
import { salesInvoices, salesInvoiceItems, companies, accounts } from '../schema';
import { createId } from '@paralleldrive/cuid2';
// import { eq } from 'drizzle-orm'; // Unused

async function seedSalesInvoices() {
  console.log('📄 Starting sales invoices seed...');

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
    
    // Find receivable account for debitTo
    const receivableAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('receivable')
    );
    
    // Find income accounts for items
    const incomeAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('income') ||
             acc.accountName?.toLowerCase().includes('revenue') ||
             acc.accountName?.toLowerCase().includes('sales')
    );

    const defaultReceivable = receivableAccounts[0] || existingAccounts[0];
    const defaultIncomeAccount = incomeAccounts[0] || existingAccounts[0];

    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    // const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000); // Unused

    // Generate sales invoices
    const salesInvoiceData = [
      {
        namingSeries: 'SI-',
        customer: 'CUST-001',
        customerName: 'Global Trading Co',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 31 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        debitTo: defaultReceivable.id,
        partyAccountCurrency: 'USD',
        netTotal: '15000.00',
        baseNetTotal: '15000.00',
        totalTaxesAndCharges: '1500.00',
        baseTotalTaxesAndCharges: '1500.00',
        discountAmount: '0.00',
        baseDiscountAmount: '0.00',
        grandTotal: '16500.00',
        baseGrandTotal: '16500.00',
        roundingAdjustment: '0.00',
        baseRoundingAdjustment: '0.00',
        roundedTotal: '16500.00',
        baseRoundedTotal: '16500.00',
        totalAdvance: '0.00',
        baseTotalAdvance: '0.00',
        outstandingAmount: '16500.00',
        baseOutstandingAmount: '16500.00',
        paidAmount: '0.00',
        basePaidAmount: '0.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        remarks: 'Invoice for software services',
        status: 'Submitted',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-001',
            itemName: 'Software Development Services',
            description: 'Custom software development for Q4 2024',
            qty: '100.000',
            uom: 'Hours',
            rate: '100.00',
            baseRate: '100.00',
            amount: '10000.00',
            baseAmount: '10000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '100.00',
            baseNetRate: '100.00',
            netAmount: '10000.00',
            baseNetAmount: '10000.00',
            incomeAccount: defaultIncomeAccount.id,
          },
          {
            itemCode: 'ITEM-002',
            itemName: 'Consulting Services',
            description: 'Business consulting and advisory',
            qty: '50.000',
            uom: 'Hours',
            rate: '100.00',
            baseRate: '100.00',
            amount: '5000.00',
            baseAmount: '5000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '100.00',
            baseNetRate: '100.00',
            netAmount: '5000.00',
            baseNetAmount: '5000.00',
            incomeAccount: defaultIncomeAccount.id,
          },
        ],
      },
      {
        namingSeries: 'SI-',
        customer: 'CUST-002',
        customerName: 'Tech Solutions LLC',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 32 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        debitTo: defaultReceivable.id,
        partyAccountCurrency: 'USD',
        netTotal: '8500.00',
        baseNetTotal: '8500.00',
        totalTaxesAndCharges: '850.00',
        baseTotalTaxesAndCharges: '850.00',
        discountAmount: '500.00',
        baseDiscountAmount: '500.00',
        grandTotal: '8850.00',
        baseGrandTotal: '8850.00',
        roundingAdjustment: '0.00',
        baseRoundingAdjustment: '0.00',
        roundedTotal: '8850.00',
        baseRoundedTotal: '8850.00',
        totalAdvance: '0.00',
        baseTotalAdvance: '0.00',
        outstandingAmount: '8850.00',
        baseOutstandingAmount: '8850.00',
        paidAmount: '0.00',
        basePaidAmount: '0.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        remarks: 'Partial payment invoice',
        status: 'Draft',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-003',
            itemName: 'Web Development',
            description: 'Website development and maintenance',
            qty: '80.000',
            uom: 'Hours',
            rate: '100.00',
            baseRate: '100.00',
            amount: '8000.00',
            baseAmount: '8000.00',
            discountPercentage: '5.00',
            discountAmount: '400.00',
            netRate: '95.00',
            baseNetRate: '95.00',
            netAmount: '7600.00',
            baseNetAmount: '7600.00',
            incomeAccount: defaultIncomeAccount.id,
          },
          {
            itemCode: 'ITEM-004',
            itemName: 'Support Services',
            description: 'Monthly support and maintenance',
            qty: '10.000',
            uom: 'Hours',
            rate: '100.00',
            baseRate: '100.00',
            amount: '1000.00',
            baseAmount: '1000.00',
            discountPercentage: '10.00',
            discountAmount: '100.00',
            netRate: '90.00',
            baseNetRate: '90.00',
            netAmount: '900.00',
            baseNetAmount: '900.00',
            incomeAccount: defaultIncomeAccount.id,
          },
        ],
      },
      {
        namingSeries: 'SI-',
        customer: 'CUST-003',
        customerName: 'Enterprise Corp',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 33 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        debitTo: defaultReceivable.id,
        partyAccountCurrency: 'USD',
        netTotal: '25000.00',
        baseNetTotal: '25000.00',
        totalTaxesAndCharges: '2500.00',
        baseTotalTaxesAndCharges: '2500.00',
        discountAmount: '0.00',
        baseDiscountAmount: '0.00',
        grandTotal: '27500.00',
        baseGrandTotal: '27500.00',
        roundingAdjustment: '0.00',
        baseRoundingAdjustment: '0.00',
        roundedTotal: '27500.00',
        baseRoundedTotal: '27500.00',
        totalAdvance: '5000.00',
        baseTotalAdvance: '5000.00',
        outstandingAmount: '22500.00',
        baseOutstandingAmount: '22500.00',
        paidAmount: '5000.00',
        basePaidAmount: '5000.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        remarks: 'Large enterprise project invoice',
        status: 'Submitted',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-005',
            itemName: 'Enterprise Software License',
            description: 'Annual enterprise software license',
            qty: '1.000',
            uom: 'Unit',
            rate: '20000.00',
            baseRate: '20000.00',
            amount: '20000.00',
            baseAmount: '20000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '20000.00',
            baseNetRate: '20000.00',
            netAmount: '20000.00',
            baseNetAmount: '20000.00',
            incomeAccount: defaultIncomeAccount.id,
          },
          {
            itemCode: 'ITEM-006',
            itemName: 'Implementation Services',
            description: 'Software implementation and training',
            qty: '50.000',
            uom: 'Hours',
            rate: '100.00',
            baseRate: '100.00',
            amount: '5000.00',
            baseAmount: '5000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '100.00',
            baseNetRate: '100.00',
            netAmount: '5000.00',
            baseNetAmount: '5000.00',
            incomeAccount: defaultIncomeAccount.id,
          },
        ],
      },
      {
        namingSeries: 'SI-',
        customer: 'CUST-001',
        customerName: 'Global Trading Co',
        companyId: company.id,
        postingDate: new Date(lastMonth.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastMonth.getTime() + 40 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        debitTo: defaultReceivable.id,
        partyAccountCurrency: 'USD',
        netTotal: '12000.00',
        baseNetTotal: '12000.00',
        totalTaxesAndCharges: '1200.00',
        baseTotalTaxesAndCharges: '1200.00',
        discountAmount: '0.00',
        baseDiscountAmount: '0.00',
        grandTotal: '13200.00',
        baseGrandTotal: '13200.00',
        roundingAdjustment: '0.00',
        baseRoundingAdjustment: '0.00',
        roundedTotal: '13200.00',
        baseRoundedTotal: '13200.00',
        totalAdvance: '0.00',
        baseTotalAdvance: '0.00',
        outstandingAmount: '0.00',
        baseOutstandingAmount: '0.00',
        paidAmount: '13200.00',
        basePaidAmount: '13200.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        remarks: 'Fully paid invoice',
        status: 'Submitted',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-007',
            itemName: 'Cloud Services',
            description: 'Monthly cloud hosting and services',
            qty: '12.000',
            uom: 'Months',
            rate: '1000.00',
            baseRate: '1000.00',
            amount: '12000.00',
            baseAmount: '12000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '1000.00',
            baseNetRate: '1000.00',
            netAmount: '12000.00',
            baseNetAmount: '12000.00',
            incomeAccount: defaultIncomeAccount.id,
          },
        ],
      },
      {
        namingSeries: 'SI-RET-',
        customer: 'CUST-002',
        customerName: 'Tech Solutions LLC',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 34 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        debitTo: defaultReceivable.id,
        partyAccountCurrency: 'USD',
        netTotal: '2000.00',
        baseNetTotal: '2000.00',
        totalTaxesAndCharges: '200.00',
        baseTotalTaxesAndCharges: '200.00',
        discountAmount: '0.00',
        baseDiscountAmount: '0.00',
        grandTotal: '2200.00',
        baseGrandTotal: '2200.00',
        roundingAdjustment: '0.00',
        baseRoundingAdjustment: '0.00',
        roundedTotal: '2200.00',
        baseRoundedTotal: '2200.00',
        totalAdvance: '0.00',
        baseTotalAdvance: '0.00',
        outstandingAmount: '2200.00',
        baseOutstandingAmount: '2200.00',
        paidAmount: '0.00',
        basePaidAmount: '0.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        isReturn: true,
        returnAgainst: 'SI-001', // Reference to original invoice
        remarks: 'Return invoice for defective items',
        status: 'Draft',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-003',
            itemName: 'Web Development',
            description: 'Returned service - defective delivery',
            qty: '20.000',
            uom: 'Hours',
            rate: '100.00',
            baseRate: '100.00',
            amount: '2000.00',
            baseAmount: '2000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '100.00',
            baseNetRate: '100.00',
            netAmount: '2000.00',
            baseNetAmount: '2000.00',
            incomeAccount: defaultIncomeAccount.id,
          },
        ],
      },
    ];

    // Insert sales invoices
    const createdInvoices = [];
    for (const invoiceData of salesInvoiceData) {
      const { items, ...invoiceFields } = invoiceData;
      
      const [invoice] = await db
        .insert(salesInvoices)
        .values({
          id: createId(),
          ...invoiceFields,
        })
        .returning();

      // Insert items
      if (items && items.length > 0) {
        const itemData = items.map((item: any) => ({
          id: createId(),
          salesInvoiceId: invoice.id,
          itemCode: item.itemCode,
          itemName: item.itemName || null,
          description: item.description || null,
          qty: item.qty,
          uom: item.uom || null,
          rate: item.rate,
          baseRate: item.baseRate,
          amount: item.amount,
          baseAmount: item.baseAmount,
          discountPercentage: item.discountPercentage || '0.00',
          discountAmount: item.discountAmount || '0.00',
          netRate: item.netRate,
          baseNetRate: item.baseNetRate,
          netAmount: item.netAmount,
          baseNetAmount: item.baseNetAmount,
          incomeAccount: item.incomeAccount || null,
          costCenterId: item.costCenterId || null,
          project: item.project || null,
          salesOrder: item.salesOrder || null,
          salesOrderItem: item.salesOrderItem || null,
          deliveryNote: item.deliveryNote || null,
          deliveryNoteItem: item.deliveryNoteItem || null,
          warehouse: item.warehouse || null,
        }));

        await db.insert(salesInvoiceItems).values(itemData);
      }

      createdInvoices.push(invoice);
    }

    console.log(`✅ Created ${createdInvoices.length} sales invoices`);
    console.log(`   - Regular invoices: ${salesInvoiceData.filter(i => !i.isReturn).length}`);
    console.log(`   - Return invoices: ${salesInvoiceData.filter(i => i.isReturn).length}`);
    console.log(`   - Submitted: ${salesInvoiceData.filter(i => i.status === 'Submitted').length}`);
    console.log(`   - Draft: ${salesInvoiceData.filter(i => i.status === 'Draft').length}`);
    console.log(`   - Total items: ${salesInvoiceData.reduce((sum, inv) => sum + (inv.items?.length || 0), 0)}`);

    console.log(`\n✅ Sales invoices seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding sales invoices:', error);
    process.exit(1);
  }
}

seedSalesInvoices();

