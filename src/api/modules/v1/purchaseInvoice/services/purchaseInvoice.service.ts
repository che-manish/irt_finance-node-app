import { purchaseInvoiceRepository } from '../repositories/purchaseInvoice.repository';
import { CreatePurchaseInvoiceDto, UpdatePurchaseInvoiceDto, PurchaseInvoiceResponse } from '../types/purchaseInvoice.types';
import { NotFoundError, ConflictError } from '../../../../../shared/utils/errors';
import { roundTo } from '../../../../../shared/utils/helpers';
import { glEntryService } from '../../../../../core/services/gl-entry.service';
import { purchaseInvoiceValidation } from './purchaseInvoice.validation';
import { purchaseInvoiceBusinessLogic } from './purchaseInvoice.businessLogic';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewGLEntry } from '../../../../../db/schema';

export class PurchaseInvoiceService {
  async getAllPurchaseInvoices(filters?: {
    companyId?: string;
    supplier?: string;
    status?: string;
    isReturn?: boolean;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
  }): Promise<PurchaseInvoiceResponse[]> {
    const invoices = await purchaseInvoiceRepository.findAll(filters);
    
    // Fetch items for each invoice
    const invoicesWithItems = await Promise.all(
      invoices.map(async (invoice) => {
        const items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(invoice.id);
        return {
          ...invoice,
          items,
          isActive: invoice.isActive ?? true,
        };
      })
    );

    return invoicesWithItems;
  }

  async getPurchaseInvoiceById(id: string): Promise<PurchaseInvoiceResponse> {
    const invoice = await purchaseInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Purchase invoice not found');
    }

    const items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(id);

    return {
      ...invoice,
      items,
      isActive: invoice.isActive ?? true,
    };
  }

  async createPurchaseInvoice(
    data: CreatePurchaseInvoiceDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PurchaseInvoiceResponse> {
    // Run all Frappe business logic validations
    await purchaseInvoiceValidation.validatePurchaseInvoice(data);

    // Apply Frappe business logic functions
    const conversionRate = data.conversionRate || 1;

    // 1. Set missing values (credit_to, due_date, etc.)
    const missingValues = purchaseInvoiceBusinessLogic.setMissingValues(data);
    if (missingValues.creditTo && !data.creditTo) {
      data.creditTo = missingValues.creditTo;
    }
    if (missingValues.dueDate && !data.dueDate) {
      data.dueDate = missingValues.dueDate;
    }
    if (missingValues.partyAccountCurrency && !data.partyAccountCurrency) {
      data.partyAccountCurrency = missingValues.partyAccountCurrency;
    }

    // 2. Set expense account for items
    data.items = purchaseInvoiceBusinessLogic.setExpenseAccount(data.items, data.companyId);

    // 3. Calculate taxes and totals
    const totals = purchaseInvoiceBusinessLogic.calculateTaxesAndTotals(
      data.items,
      [], // taxes - would need to process tax template
      data.discountAmount || 0,
      conversionRate
    );

    // 4. Set against expense account (stored but not currently used in response)
    purchaseInvoiceBusinessLogic.setAgainstExpenseAccount(data.items);

    // 5. Calculate outstanding amount
    const outstandingAmount = purchaseInvoiceBusinessLogic.calculateOutstandingAmount(
      totals.roundedTotal,
      0, // paidAmount - initially 0
      0  // writeOffAmount
    );

    // 6. Set status
    const status = purchaseInvoiceBusinessLogic.setStatus(
      totals.roundedTotal,
      outstandingAmount,
      0, // paidAmount
      data.isReturn || false,
      false // isCancelled
    );

    // 7. Create remarks
    const remarks = purchaseInvoiceBusinessLogic.createRemarks(data);

    // Prepare purchase invoice data
    const postingDate = new Date(data.postingDate);
    const dueDate = data.dueDate ? new Date(data.dueDate) : undefined;
    const billDate = data.billDate ? new Date(data.billDate) : undefined;
    
    const purchaseInvoiceData = {
      namingSeries: data.namingSeries,
      supplier: data.supplier,
      supplierName: data.supplierName,
      companyId: data.companyId,
      postingDate: postingDate.toISOString().split('T')[0],
      dueDate: dueDate ? dueDate.toISOString().split('T')[0] : undefined,
      billNo: data.billNo,
      billDate: billDate ? billDate.toISOString().split('T')[0] : undefined,
      currency: data.currency || 'USD',
      conversionRate: conversionRate.toString(),
      creditTo: data.creditTo,
      partyAccountCurrency: data.partyAccountCurrency || data.currency || 'USD',
      netTotal: totals.netTotal.toString(),
      baseNetTotal: totals.baseNetTotal.toString(),
      totalTaxesAndCharges: totals.totalTaxesAndCharges.toString(),
      baseTotalTaxesAndCharges: totals.baseTotalTaxesAndCharges.toString(),
      discountAmount: roundTo(data.discountAmount || 0, 2).toString(),
      baseDiscountAmount: roundTo((data.discountAmount || 0) * conversionRate, 2).toString(),
      grandTotal: totals.grandTotal.toString(),
      baseGrandTotal: totals.baseGrandTotal.toString(),
      roundingAdjustment: totals.roundingAdjustment.toString(),
      baseRoundingAdjustment: roundTo(totals.roundingAdjustment * conversionRate, 2).toString(),
      roundedTotal: totals.roundedTotal.toString(),
      baseRoundedTotal: roundTo(totals.roundedTotal * conversionRate, 2).toString(),
      totalAdvance: '0',
      baseTotalAdvance: '0',
      outstandingAmount: outstandingAmount.toString(),
      baseOutstandingAmount: roundTo(outstandingAmount * conversionRate, 2).toString(),
      paidAmount: '0',
      basePaidAmount: '0',
      writeOffAmount: '0',
      baseWriteOffAmount: '0',
      costCenterId: data.costCenterId,
      project: data.project,
      purchaseOrder: data.purchaseOrder,
      purchaseReceipt: data.purchaseReceipt,
      isReturn: data.isReturn || false,
      returnAgainst: data.returnAgainst,
      isOpening: data.isOpening || false,
      remarks: remarks,
      status,
      isActive: true,
    };

    // Create purchase invoice
    const invoice = await purchaseInvoiceRepository.create(
      purchaseInvoiceData,
      data.items.map(item => {
        const amount = item.qty * item.rate;
        const discountAmount = item.discountAmount || (item.discountPercentage ? (amount * item.discountPercentage / 100) : 0);
        const netAmount = amount - discountAmount;
        
        return {
          itemCode: item.itemCode,
          itemName: item.itemName,
          description: item.description,
          qty: roundTo(item.qty, 3).toString(),
          uom: item.uom,
          rate: roundTo(item.rate, 2).toString(),
          baseRate: roundTo(item.rate * conversionRate, 2).toString(),
          amount: roundTo(amount, 2).toString(),
          baseAmount: roundTo(amount * conversionRate, 2).toString(),
          discountPercentage: item.discountPercentage ? roundTo(item.discountPercentage, 2).toString() : '0',
          discountAmount: roundTo(discountAmount, 2).toString(),
          netRate: roundTo(item.rate - (discountAmount / item.qty), 2).toString(),
          baseNetRate: roundTo((item.rate - (discountAmount / item.qty)) * conversionRate, 2).toString(),
          netAmount: roundTo(netAmount, 2).toString(),
          baseNetAmount: roundTo(netAmount * conversionRate, 2).toString(),
          expenseAccount: item.expenseAccount,
          costCenterId: item.costCenterId,
          project: item.project,
          purchaseOrder: item.purchaseOrder,
          purchaseOrderItem: item.purchaseOrderItem,
          purchaseReceipt: item.purchaseReceipt,
          purchaseReceiptItem: item.purchaseReceiptItem,
          warehouse: item.warehouse,
        };
      })
    );

    const items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(invoice.id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CREATE',
        entityType: 'PurchaseInvoice',
        entityId: invoice.id,
        description: `Created purchase invoice for supplier: ${invoice.supplierName || invoice.supplier}`,
        currentData: {
          supplier: invoice.supplier,
          supplierName: invoice.supplierName,
          companyId: invoice.companyId,
          postingDate: invoice.postingDate,
          grandTotal: invoice.grandTotal,
          status: invoice.status,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...invoice,
      items,
      isActive: invoice.isActive ?? true,
    };
  }

  async updatePurchaseInvoice(
    id: string,
    data: UpdatePurchaseInvoiceDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PurchaseInvoiceResponse> {
    const existingInvoice = await purchaseInvoiceRepository.findById(id, false);
    
    if (!existingInvoice) {
      throw new NotFoundError('Purchase invoice not found');
    }

    if (!existingInvoice.isActive) {
      throw new ConflictError('Cannot update deleted purchase invoice');
    }

    if (existingInvoice.status === 'Submitted') {
      throw new ConflictError('Cannot update submitted purchase invoice');
    }

    // Run validations
    const updateData = { ...existingInvoice, ...data };
    await purchaseInvoiceValidation.validatePurchaseInvoice(updateData as CreatePurchaseInvoiceDto, id);

    // Recalculate totals if items are updated
    let updatePayload: any = {};
    if (data.items) {
      let netTotal = 0;
      const conversionRate = data.conversionRate ?? parseFloat(existingInvoice.conversionRate || '1');
      
      for (const item of data.items) {
        const amount = item.qty * item.rate;
        const discountAmount = item.discountAmount || (item.discountPercentage ? (amount * item.discountPercentage / 100) : 0);
        netTotal += amount - discountAmount;
      }

      const discountAmount = data.discountAmount || 0;
      const grandTotal = netTotal - discountAmount;
      
      updatePayload.netTotal = roundTo(netTotal, 2).toString();
      updatePayload.baseNetTotal = roundTo(netTotal * conversionRate, 2).toString();
      updatePayload.grandTotal = roundTo(grandTotal, 2).toString();
      updatePayload.baseGrandTotal = roundTo(grandTotal * conversionRate, 2).toString();
      updatePayload.outstandingAmount = roundTo(grandTotal, 2).toString();
    }

    if (data.postingDate) {
      updatePayload.postingDate = new Date(data.postingDate).toISOString().split('T')[0];
    }
    if (data.dueDate) {
      updatePayload.dueDate = new Date(data.dueDate).toISOString().split('T')[0];
    }
    if (data.billDate) {
      updatePayload.billDate = new Date(data.billDate).toISOString().split('T')[0];
    }

    // Update purchase invoice
    const updated = await purchaseInvoiceRepository.update(id, {
      ...data,
      ...updatePayload,
    });

    // Update items if provided
    if (data.items) {
      const conversionRate = data.conversionRate ?? parseFloat(existingInvoice.conversionRate || '1');
      await purchaseInvoiceRepository.updateItems(
        id,
        data.items.map(item => {
          const amount = item.qty * item.rate;
          const discountAmount = item.discountAmount || (item.discountPercentage ? (amount * item.discountPercentage / 100) : 0);
          const netAmount = amount - discountAmount;
          
          return {
            itemCode: item.itemCode,
            itemName: item.itemName,
            description: item.description,
            qty: roundTo(item.qty, 3).toString(),
            uom: item.uom,
            rate: roundTo(item.rate, 2).toString(),
            baseRate: roundTo(item.rate * conversionRate, 2).toString(),
            amount: roundTo(amount, 2).toString(),
            baseAmount: roundTo(amount * conversionRate, 2).toString(),
            discountPercentage: item.discountPercentage ? roundTo(item.discountPercentage, 2).toString() : '0',
            discountAmount: roundTo(discountAmount, 2).toString(),
            netRate: roundTo(item.rate - (discountAmount / item.qty), 2).toString(),
            baseNetRate: roundTo((item.rate - (discountAmount / item.qty)) * conversionRate, 2).toString(),
            netAmount: roundTo(netAmount, 2).toString(),
            baseNetAmount: roundTo(netAmount * conversionRate, 2).toString(),
            expenseAccount: item.expenseAccount,
            costCenterId: item.costCenterId,
            project: item.project,
            purchaseOrder: item.purchaseOrder,
            purchaseOrderItem: item.purchaseOrderItem,
            purchaseReceipt: item.purchaseReceipt,
            purchaseReceiptItem: item.purchaseReceiptItem,
            warehouse: item.warehouse,
          };
        })
      );
    }

    const items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'PurchaseInvoice',
        id,
        {
          supplier: existingInvoice.supplier,
          grandTotal: existingInvoice.grandTotal,
          status: existingInvoice.status,
        },
        {
          supplier: updated.supplier,
          grandTotal: updated.grandTotal,
          status: updated.status,
        },
        `Updated purchase invoice: ${updated.supplierName || updated.supplier}`,
        undefined,
        ipAddress,
        userAgent
      );
    }

    return {
      ...updated,
      items,
      isActive: updated.isActive ?? true,
    };
  }

  async deletePurchaseInvoice(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PurchaseInvoiceResponse> {
    const invoice = await purchaseInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Purchase invoice not found');
    }

    if (!invoice.isActive) {
      throw new ConflictError('Purchase invoice is already deleted');
    }

    if (invoice.status === 'Submitted') {
      throw new ConflictError('Cannot delete submitted purchase invoice. Cancel it first.');
    }

    // Soft delete
    const deleted = await purchaseInvoiceRepository.delete(id);
    const items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'DELETE',
        entityType: 'PurchaseInvoice',
        entityId: id,
        description: `Deleted purchase invoice: ${invoice.supplierName || invoice.supplier}`,
        currentData: {
          supplier: invoice.supplier,
          grandTotal: invoice.grandTotal,
          status: invoice.status,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...deleted,
      items,
      isActive: false,
    };
  }

  async submitPurchaseInvoice(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PurchaseInvoiceResponse> {
    const invoice = await purchaseInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Purchase invoice not found');
    }

    if (!invoice.isActive) {
      throw new ConflictError('Cannot submit deleted purchase invoice');
    }

    if (invoice.status === 'Submitted') {
      throw new ConflictError('Purchase invoice is already submitted');
    }

    if (invoice.status === 'Cancelled') {
      throw new ConflictError('Cannot submit cancelled purchase invoice');
    }

    // Create GL entries
    await this.createGLEntries(invoice);

    // Update status to Submitted
    const submitted = await purchaseInvoiceRepository.submit(id);
    const items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'SUBMIT',
        entityType: 'PurchaseInvoice',
        entityId: id,
        description: `Submitted purchase invoice: ${invoice.supplierName || invoice.supplier}`,
        currentData: {
          supplier: invoice.supplier,
          grandTotal: invoice.grandTotal,
          status: 'Submitted',
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...submitted,
      items,
      isActive: submitted.isActive ?? true,
    };
  }

  async cancelPurchaseInvoice(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PurchaseInvoiceResponse> {
    const invoice = await purchaseInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Purchase invoice not found');
    }

    if (invoice.status !== 'Submitted') {
      throw new ConflictError('Only submitted purchase invoices can be cancelled');
    }

    // Cancel GL entries
    await glEntryService.cancelGLEntries('Purchase Invoice', id);

    // Update status to Cancelled
    const cancelled = await purchaseInvoiceRepository.cancel(id);
    const items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CANCEL',
        entityType: 'PurchaseInvoice',
        entityId: id,
        description: `Cancelled purchase invoice: ${invoice.supplierName || invoice.supplier}`,
        currentData: {
          supplier: invoice.supplier,
          grandTotal: invoice.grandTotal,
          status: 'Cancelled',
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...cancelled,
      items,
      isActive: cancelled.isActive ?? true,
    };
  }

  /**
   * Create GL entries for purchase invoice
   */
  private async createGLEntries(invoice: any): Promise<void> {
    const glEntries: NewGLEntry[] = [];
    const postingDate = invoice.postingDate;
    const companyId = invoice.companyId;
    
    // Fetch items if not already loaded
    let items = invoice.items;
    if (!items) {
      items = await purchaseInvoiceRepository.findItemsByPurchaseInvoiceId(invoice.id);
    }

    // Debit: Expense Accounts (from items)
    for (const item of items) {
      if (item.expenseAccount) {
        glEntries.push({
          accountId: item.expenseAccount,
          companyId,
          postingDate,
          voucherType: 'Purchase Invoice',
          voucherNo: invoice.id,
          debit: item.baseNetAmount || '0',
          credit: '0',
          costCenterId: item.costCenterId || invoice.costCenterId || undefined,
          project: item.project || invoice.project || undefined,
          againstVoucher: invoice.id,
          remarks: `Item: ${item.itemName || item.itemCode}`,
        });
      }
    }

    // Credit: Supplier Payable Account
    if (invoice.creditTo) {
      glEntries.push({
        accountId: invoice.creditTo,
        companyId,
        postingDate,
        voucherType: 'Purchase Invoice',
        voucherNo: invoice.id,
        debit: '0',
        credit: invoice.baseGrandTotal || '0',
        costCenterId: invoice.costCenterId || undefined,
        project: invoice.project || undefined,
        partyType: 'Supplier',
        party: invoice.supplier || undefined,
        againstVoucher: invoice.id,
        remarks: invoice.remarks || undefined,
      });
    }

    // Debit: Tax Accounts (if any taxes)
    if (parseFloat(invoice.baseTotalTaxesAndCharges || '0') > 0) {
      // In a real implementation, you would create separate GL entries for each tax
      // For now, we'll skip tax GL entries as they require tax template details
    }

    // Create GL entries
    if (glEntries.length > 0) {
      await glEntryService.createGLEntries(glEntries);
    }
  }
}

export const purchaseInvoiceService = new PurchaseInvoiceService();

