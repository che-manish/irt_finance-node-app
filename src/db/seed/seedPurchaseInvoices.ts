import { db } from '../../config/database';
import { purchaseInvoices, purchaseInvoiceItems, companies, accounts } from '../schema';
import { createId } from '@paralleldrive/cuid2';

async function seedPurchaseInvoices() {
  console.log('📦 Starting purchase invoices seed...');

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
    
    // Find payable account for creditTo
    const payableAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('payable')
    );
    
    // Find expense accounts for items
    const expenseAccounts = existingAccounts.filter(
      acc => acc.accountType?.toLowerCase().includes('expense') ||
             acc.accountName?.toLowerCase().includes('cost') ||
             acc.accountName?.toLowerCase().includes('expense')
    );

    const defaultPayable = payableAccounts[0] || existingAccounts[0];
    const defaultExpenseAccount = expenseAccounts[0] || existingAccounts[0];

    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Generate purchase invoices
    const purchaseInvoiceData = [
      {
        namingSeries: 'PI-',
        supplier: 'SUP-001',
        supplierName: 'ABC Suppliers Ltd',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 31 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        billNo: 'BILL-2024-001',
        billDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        creditTo: defaultPayable.id,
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
        remarks: 'Invoice for office supplies and equipment',
        status: 'Submitted',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-PUR-001',
            itemName: 'Office Chairs',
            description: 'Ergonomic office chairs - 10 units',
            qty: '10.000',
            uom: 'Unit',
            rate: '500.00',
            baseRate: '500.00',
            amount: '5000.00',
            baseAmount: '5000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '500.00',
            baseNetRate: '500.00',
            netAmount: '5000.00',
            baseNetAmount: '5000.00',
            expenseAccount: defaultExpenseAccount.id,
          },
          {
            itemCode: 'ITEM-PUR-002',
            itemName: 'Office Desks',
            description: 'Standing desks - 5 units',
            qty: '5.000',
            uom: 'Unit',
            rate: '1000.00',
            baseRate: '1000.00',
            amount: '5000.00',
            baseAmount: '5000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '1000.00',
            baseNetRate: '1000.00',
            netAmount: '5000.00',
            baseNetAmount: '5000.00',
            expenseAccount: defaultExpenseAccount.id,
          },
        ],
      },
      {
        namingSeries: 'PI-',
        supplier: 'SUP-002',
        supplierName: 'XYZ Manufacturing Inc',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 32 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        billNo: 'BILL-2024-002',
        billDate: new Date(lastWeek.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        creditTo: defaultPayable.id,
        partyAccountCurrency: 'USD',
        netTotal: '7500.00',
        baseNetTotal: '7500.00',
        totalTaxesAndCharges: '750.00',
        baseTotalTaxesAndCharges: '750.00',
        discountAmount: '500.00',
        baseDiscountAmount: '500.00',
        grandTotal: '7750.00',
        baseGrandTotal: '7750.00',
        roundingAdjustment: '0.00',
        baseRoundingAdjustment: '0.00',
        roundedTotal: '7750.00',
        baseRoundedTotal: '7750.00',
        totalAdvance: '0.00',
        baseTotalAdvance: '0.00',
        outstandingAmount: '7750.00',
        baseOutstandingAmount: '7750.00',
        paidAmount: '0.00',
        basePaidAmount: '0.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        remarks: 'Monthly rent and utilities invoice',
        status: 'Draft',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-PUR-003',
            itemName: 'Rent Payment',
            description: 'Office rent for December 2024',
            qty: '1.000',
            uom: 'Month',
            rate: '6000.00',
            baseRate: '6000.00',
            amount: '6000.00',
            baseAmount: '6000.00',
            discountPercentage: '5.00',
            discountAmount: '300.00',
            netRate: '5700.00',
            baseNetRate: '5700.00',
            netAmount: '5700.00',
            baseNetAmount: '5700.00',
            expenseAccount: defaultExpenseAccount.id,
          },
          {
            itemCode: 'ITEM-PUR-004',
            itemName: 'Utilities',
            description: 'Electricity and water bills',
            qty: '1.000',
            uom: 'Month',
            rate: '2000.00',
            baseRate: '2000.00',
            amount: '2000.00',
            baseAmount: '2000.00',
            discountPercentage: '10.00',
            discountAmount: '200.00',
            netRate: '1800.00',
            baseNetRate: '1800.00',
            netAmount: '1800.00',
            baseNetAmount: '1800.00',
            expenseAccount: defaultExpenseAccount.id,
          },
        ],
      },
      {
        namingSeries: 'PI-',
        supplier: 'SUP-003',
        supplierName: 'Tech Equipment Co',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 33 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        billNo: 'BILL-2024-003',
        billDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        creditTo: defaultPayable.id,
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
        remarks: 'Large equipment purchase with advance payment',
        status: 'Submitted',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-PUR-005',
            itemName: 'Server Equipment',
            description: 'Enterprise server hardware',
            qty: '2.000',
            uom: 'Unit',
            rate: '10000.00',
            baseRate: '10000.00',
            amount: '20000.00',
            baseAmount: '20000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '10000.00',
            baseNetRate: '10000.00',
            netAmount: '20000.00',
            baseNetAmount: '20000.00',
            expenseAccount: defaultExpenseAccount.id,
          },
          {
            itemCode: 'ITEM-PUR-006',
            itemName: 'Network Equipment',
            description: 'Switches and routers',
            qty: '5.000',
            uom: 'Unit',
            rate: '1000.00',
            baseRate: '1000.00',
            amount: '5000.00',
            baseAmount: '5000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '1000.00',
            baseNetRate: '1000.00',
            netAmount: '5000.00',
            baseNetAmount: '5000.00',
            expenseAccount: defaultExpenseAccount.id,
          },
        ],
      },
      {
        namingSeries: 'PI-',
        supplier: 'SUP-001',
        supplierName: 'ABC Suppliers Ltd',
        companyId: company.id,
        postingDate: new Date(lastMonth.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastMonth.getTime() + 40 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        billNo: 'BILL-2024-004',
        billDate: new Date(lastMonth.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        creditTo: defaultPayable.id,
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
        outstandingAmount: '0.00',
        baseOutstandingAmount: '0.00',
        paidAmount: '8800.00',
        basePaidAmount: '8800.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        remarks: 'Fully paid invoice',
        status: 'Submitted',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-PUR-007',
            itemName: 'Office Supplies',
            description: 'Stationery and office materials',
            qty: '100.000',
            uom: 'Unit',
            rate: '80.00',
            baseRate: '80.00',
            amount: '8000.00',
            baseAmount: '8000.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '80.00',
            baseNetRate: '80.00',
            netAmount: '8000.00',
            baseNetAmount: '8000.00',
            expenseAccount: defaultExpenseAccount.id,
          },
        ],
      },
      {
        namingSeries: 'PI-RET-',
        supplier: 'SUP-002',
        supplierName: 'XYZ Manufacturing Inc',
        companyId: company.id,
        postingDate: new Date(lastWeek.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dueDate: new Date(lastWeek.getTime() + 34 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        billNo: 'BILL-RET-2024-001',
        billDate: new Date(lastWeek.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        currency: 'USD',
        conversionRate: '1.000000',
        creditTo: defaultPayable.id,
        partyAccountCurrency: 'USD',
        netTotal: '1500.00',
        baseNetTotal: '1500.00',
        totalTaxesAndCharges: '150.00',
        baseTotalTaxesAndCharges: '150.00',
        discountAmount: '0.00',
        baseDiscountAmount: '0.00',
        grandTotal: '1650.00',
        baseGrandTotal: '1650.00',
        roundingAdjustment: '0.00',
        baseRoundingAdjustment: '0.00',
        roundedTotal: '1650.00',
        baseRoundedTotal: '1650.00',
        totalAdvance: '0.00',
        baseTotalAdvance: '0.00',
        outstandingAmount: '1650.00',
        baseOutstandingAmount: '1650.00',
        paidAmount: '0.00',
        basePaidAmount: '0.00',
        writeOffAmount: '0.00',
        baseWriteOffAmount: '0.00',
        isReturn: true,
        returnAgainst: 'PI-001', // Reference to original invoice
        remarks: 'Return invoice for defective items',
        status: 'Draft',
        isActive: true,
        items: [
          {
            itemCode: 'ITEM-PUR-003',
            itemName: 'Rent Payment',
            description: 'Returned - defective service',
            qty: '1.000',
            uom: 'Month',
            rate: '1500.00',
            baseRate: '1500.00',
            amount: '1500.00',
            baseAmount: '1500.00',
            discountPercentage: '0.00',
            discountAmount: '0.00',
            netRate: '1500.00',
            baseNetRate: '1500.00',
            netAmount: '1500.00',
            baseNetAmount: '1500.00',
            expenseAccount: defaultExpenseAccount.id,
          },
        ],
      },
    ];

    // Insert purchase invoices
    const createdInvoices = [];
    for (const invoiceData of purchaseInvoiceData) {
      const { items, ...invoiceFields } = invoiceData;
      
      const [invoice] = await db
        .insert(purchaseInvoices)
        .values({
          id: createId(),
          ...invoiceFields,
        })
        .returning();

      // Insert items
      if (items && items.length > 0) {
        const itemData = items.map(item => ({
          id: createId(),
          purchaseInvoiceId: invoice.id,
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
          expenseAccount: item.expenseAccount || null,
          costCenterId: (item as any).costCenterId || null,
          project: (item as any).project || null,
          purchaseOrder: (item as any).purchaseOrder || null,
          purchaseOrderItem: (item as any).purchaseOrderItem || null,
          purchaseReceipt: (item as any).purchaseReceipt || null,
          purchaseReceiptItem: (item as any).purchaseReceiptItem || null,
          warehouse: (item as any).warehouse || null,
        }));

        await db.insert(purchaseInvoiceItems).values(itemData);
      }

      createdInvoices.push(invoice);
    }

    console.log(`✅ Created ${createdInvoices.length} purchase invoices`);
    console.log(`   - Regular invoices: ${purchaseInvoiceData.filter(i => !i.isReturn).length}`);
    console.log(`   - Return invoices: ${purchaseInvoiceData.filter(i => i.isReturn).length}`);
    console.log(`   - Submitted: ${purchaseInvoiceData.filter(i => i.status === 'Submitted').length}`);
    console.log(`   - Draft: ${purchaseInvoiceData.filter(i => i.status === 'Draft').length}`);
    console.log(`   - Total items: ${purchaseInvoiceData.reduce((sum, inv) => sum + (inv.items?.length || 0), 0)}`);

    console.log(`\n✅ Purchase invoices seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding purchase invoices:', error);
    process.exit(1);
  }
}

seedPurchaseInvoices();

