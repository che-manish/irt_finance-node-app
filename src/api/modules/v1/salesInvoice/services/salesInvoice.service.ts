import { salesInvoiceRepository } from '../repositories/salesInvoice.repository';
import { CreateSalesInvoiceDto, UpdateSalesInvoiceDto, SalesInvoiceResponse } from '../types/salesInvoice.types';
import { NotFoundError, ConflictError } from '../../../../../shared/utils/errors';
import { roundTo } from '../../../../../shared/utils/helpers';
import { glEntryService } from '../../../../../core/services/gl-entry.service';
import { salesInvoiceValidation } from './salesInvoice.validation';
import { salesInvoiceBusinessLogic } from './salesInvoice.businessLogic';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewGLEntry } from '../../../../../db/schema';

export class SalesInvoiceService {
  async getAllSalesInvoices(filters?: {
    companyId?: string;
    customer?: string;
    status?: string;
    isReturn?: boolean;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
  }): Promise<SalesInvoiceResponse[]> {
    const invoices = await salesInvoiceRepository.findAll(filters);
    
    // Fetch items for each invoice
    const invoicesWithItems = await Promise.all(
      invoices.map(async (invoice) => {
        const items = await salesInvoiceRepository.findItemsBySalesInvoiceId(invoice.id);
        return {
          ...invoice,
          items,
          isActive: invoice.isActive ?? true,
        };
      })
    );

    return invoicesWithItems;
  }

  async getSalesInvoiceById(id: string): Promise<SalesInvoiceResponse> {
    const invoice = await salesInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Sales invoice not found');
    }

    const items = await salesInvoiceRepository.findItemsBySalesInvoiceId(id);

    return {
      ...invoice,
      items,
      isActive: invoice.isActive ?? true,
    };
  }

  async createSalesInvoice(
    data: CreateSalesInvoiceDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<SalesInvoiceResponse> {
    // Run all Frappe business logic validations
    await salesInvoiceValidation.validateSalesInvoice(data);

    // Apply Frappe business logic functions
    const conversionRate = data.conversionRate || 1;

    // 1. Set missing values (debit_to, due_date, etc.)
    const missingValues = salesInvoiceBusinessLogic.setMissingValues(data);
    if (missingValues.debitTo && !data.debitTo) {
      data.debitTo = missingValues.debitTo;
    }
    if (missingValues.dueDate && !data.dueDate) {
      data.dueDate = missingValues.dueDate;
    }
    if (missingValues.partyAccountCurrency && !data.partyAccountCurrency) {
      data.partyAccountCurrency = missingValues.partyAccountCurrency;
    }

    // 2. Set income account for fixed assets
    data.items = salesInvoiceBusinessLogic.setIncomeAccountForFixedAssets(data.items, data.companyId);

    // 3. Calculate taxes and totals
    const totals = salesInvoiceBusinessLogic.calculateTaxesAndTotals(
      data.items,
      [], // taxes - would need to process tax template
      data.discountAmount || 0,
      conversionRate
    );

    // 4. Set against income account (stored but not currently used in response)
    salesInvoiceBusinessLogic.setAgainstIncomeAccount(data.items);

    // 5. Calculate outstanding amount
    const outstandingAmount = salesInvoiceBusinessLogic.calculateOutstandingAmount(
      totals.roundedTotal,
      0, // paidAmount - initially 0
      0  // writeOffAmount
    );

    // 6. Set status
    const status = salesInvoiceBusinessLogic.setStatus(
      totals.roundedTotal,
      outstandingAmount,
      0, // paidAmount
      data.isReturn || false,
      false // isCancelled
    );

    // 7. Add remarks
    const remarks = salesInvoiceBusinessLogic.addRemarks(data);

    // Prepare sales invoice data
    const postingDate = new Date(data.postingDate);
    const dueDate = data.dueDate ? new Date(data.dueDate) : undefined;
    
    const salesInvoiceData = {
      namingSeries: data.namingSeries,
      customer: data.customer,
      customerName: data.customerName,
      companyId: data.companyId,
      postingDate: postingDate.toISOString().split('T')[0],
      dueDate: dueDate ? dueDate.toISOString().split('T')[0] : undefined,
      currency: data.currency || 'USD',
      conversionRate: conversionRate.toString(),
      debitTo: data.debitTo,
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
      salesOrder: data.salesOrder,
      deliveryNote: data.deliveryNote,
      isReturn: data.isReturn || false,
      returnAgainst: data.returnAgainst,
      isOpening: data.isOpening || false,
      remarks: remarks,
      status,
      isActive: true,
    };

    // Create sales invoice
    const invoice = await salesInvoiceRepository.create(
      salesInvoiceData,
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
          incomeAccount: item.incomeAccount,
          costCenterId: item.costCenterId,
          project: item.project,
          salesOrder: item.salesOrder,
          salesOrderItem: item.salesOrderItem,
          deliveryNote: item.deliveryNote,
          deliveryNoteItem: item.deliveryNoteItem,
          warehouse: item.warehouse,
        };
      })
    );

    const items = await salesInvoiceRepository.findItemsBySalesInvoiceId(invoice.id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CREATE',
        entityType: 'SalesInvoice',
        entityId: invoice.id,
        description: `Created sales invoice for customer: ${invoice.customerName || invoice.customer}`,
        currentData: {
          customer: invoice.customer,
          customerName: invoice.customerName,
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

  async updateSalesInvoice(
    id: string,
    data: UpdateSalesInvoiceDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<SalesInvoiceResponse> {
    const existingInvoice = await salesInvoiceRepository.findById(id, false);
    
    if (!existingInvoice) {
      throw new NotFoundError('Sales invoice not found');
    }

    if (!existingInvoice.isActive) {
      throw new ConflictError('Cannot update deleted sales invoice');
    }

    if (existingInvoice.status === 'Submitted') {
      throw new ConflictError('Cannot update submitted sales invoice');
    }

    // Run validations
    const updateData = { ...existingInvoice, ...data };
    await salesInvoiceValidation.validateSalesInvoice(updateData as CreateSalesInvoiceDto, id);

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

    // Update sales invoice
    const updated = await salesInvoiceRepository.update(id, {
      ...data,
      ...updatePayload,
    });

    // Update items if provided
    if (data.items) {
      const conversionRate = data.conversionRate ?? parseFloat(existingInvoice.conversionRate || '1');
      await salesInvoiceRepository.updateItems(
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
            incomeAccount: item.incomeAccount,
            costCenterId: item.costCenterId,
            project: item.project,
            salesOrder: item.salesOrder,
            salesOrderItem: item.salesOrderItem,
            deliveryNote: item.deliveryNote,
            deliveryNoteItem: item.deliveryNoteItem,
            warehouse: item.warehouse,
          };
        })
      );
    }

    const items = await salesInvoiceRepository.findItemsBySalesInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'SalesInvoice',
        id,
        {
          customer: existingInvoice.customer,
          grandTotal: existingInvoice.grandTotal,
          status: existingInvoice.status,
        },
        {
          customer: updated.customer,
          grandTotal: updated.grandTotal,
          status: updated.status,
        },
        `Updated sales invoice: ${updated.customerName || updated.customer}`,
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

  async deleteSalesInvoice(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<SalesInvoiceResponse> {
    const invoice = await salesInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Sales invoice not found');
    }

    if (!invoice.isActive) {
      throw new ConflictError('Sales invoice is already deleted');
    }

    if (invoice.status === 'Submitted') {
      throw new ConflictError('Cannot delete submitted sales invoice. Cancel it first.');
    }

    // Soft delete
    const deleted = await salesInvoiceRepository.delete(id);
    const items = await salesInvoiceRepository.findItemsBySalesInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'DELETE',
        entityType: 'SalesInvoice',
        entityId: id,
        description: `Deleted sales invoice: ${invoice.customerName || invoice.customer}`,
        currentData: {
          customer: invoice.customer,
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

  async submitSalesInvoice(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<SalesInvoiceResponse> {
    const invoice = await salesInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Sales invoice not found');
    }

    if (!invoice.isActive) {
      throw new ConflictError('Cannot submit deleted sales invoice');
    }

    if (invoice.status === 'Submitted') {
      throw new ConflictError('Sales invoice is already submitted');
    }

    if (invoice.status === 'Cancelled') {
      throw new ConflictError('Cannot submit cancelled sales invoice');
    }

    // Create GL entries
    await this.createGLEntries(invoice);

    // Update status to Submitted
    const submitted = await salesInvoiceRepository.submit(id);
    const items = await salesInvoiceRepository.findItemsBySalesInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'SUBMIT',
        entityType: 'SalesInvoice',
        entityId: id,
        description: `Submitted sales invoice: ${invoice.customerName || invoice.customer}`,
        currentData: {
          customer: invoice.customer,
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

  async cancelSalesInvoice(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<SalesInvoiceResponse> {
    const invoice = await salesInvoiceRepository.findById(id, false);
    
    if (!invoice) {
      throw new NotFoundError('Sales invoice not found');
    }

    if (invoice.status !== 'Submitted') {
      throw new ConflictError('Only submitted sales invoices can be cancelled');
    }

    // Cancel GL entries
    await glEntryService.cancelGLEntries('Sales Invoice', id);

    // Update status to Cancelled
    const cancelled = await salesInvoiceRepository.cancel(id);
    const items = await salesInvoiceRepository.findItemsBySalesInvoiceId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CANCEL',
        entityType: 'SalesInvoice',
        entityId: id,
        description: `Cancelled sales invoice: ${invoice.customerName || invoice.customer}`,
        currentData: {
          customer: invoice.customer,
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
   * Create GL entries for sales invoice
   */
  private async createGLEntries(invoice: any): Promise<void> {
    const glEntries: NewGLEntry[] = [];
    const postingDate = invoice.postingDate;
    const companyId = invoice.companyId;
    
    // Fetch items if not already loaded
    let items = invoice.items;
    if (!items) {
      items = await salesInvoiceRepository.findItemsBySalesInvoiceId(invoice.id);
    }

    // Debit: Customer Receivable Account
    if (invoice.debitTo) {
      glEntries.push({
        accountId: invoice.debitTo,
        companyId,
        postingDate,
        voucherType: 'Sales Invoice',
        voucherNo: invoice.id,
        debit: invoice.baseGrandTotal || '0',
        credit: '0',
        costCenterId: invoice.costCenterId || undefined,
        project: invoice.project || undefined,
        partyType: 'Customer',
        party: invoice.customer || undefined,
        againstVoucher: invoice.id,
        remarks: invoice.remarks || undefined,
      });
    }

    // Credit: Income Accounts (from items)
    for (const item of items) {
      if (item.incomeAccount) {
        glEntries.push({
          accountId: item.incomeAccount,
          companyId,
          postingDate,
          voucherType: 'Sales Invoice',
          voucherNo: invoice.id,
          debit: '0',
          credit: item.baseNetAmount || '0',
          costCenterId: item.costCenterId || invoice.costCenterId || undefined,
          project: item.project || invoice.project || undefined,
          againstVoucher: invoice.id,
          remarks: `Item: ${item.itemName || item.itemCode}`,
        });
      }
    }

    // Credit: Tax Accounts (if any taxes)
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

export const salesInvoiceService = new SalesInvoiceService();

