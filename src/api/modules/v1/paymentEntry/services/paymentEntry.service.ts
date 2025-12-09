import { paymentEntryRepository } from '../repositories/paymentEntry.repository';
import { CreatePaymentEntryDto, UpdatePaymentEntryDto, PaymentEntryResponse } from '../types/paymentEntry.types';
import { NotFoundError, ConflictError, UnprocessableEntityError } from '../../../../../shared/utils/errors';
import { roundTo } from '../../../../../shared/utils/helpers';
import { glEntryService } from '../../../../../core/services/gl-entry.service';
import { paymentEntryValidation } from './paymentEntry.validation';
import { paymentEntryBusinessLogic } from './paymentEntry.businessLogic';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewGLEntry } from '../../../../../db/schema';
import { companies } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

export class PaymentEntryService {
  async getAllPaymentEntries(filters?: {
    companyId?: string;
    paymentType?: string;
    status?: string;
    partyType?: string;
    party?: string;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
  }): Promise<PaymentEntryResponse[]> {
    const entries = await paymentEntryRepository.findAll(filters);
    
    // Fetch references for each entry
    const entriesWithReferences = await Promise.all(
      entries.map(async (entry) => {
        const references = await paymentEntryRepository.findReferencesByPaymentEntryId(entry.id);
        return {
          ...entry,
          references,
          isActive: entry.isActive ?? true,
        };
      })
    );

    return entriesWithReferences;
  }

  async getPaymentEntryById(id: string): Promise<PaymentEntryResponse> {
    const entry = await paymentEntryRepository.findById(id, false);
    
    if (!entry) {
      throw new NotFoundError('Payment entry not found');
    }

    const references = await paymentEntryRepository.findReferencesByPaymentEntryId(id);

    return {
      ...entry,
      references,
      isActive: entry.isActive ?? true,
    };
  }

  async createPaymentEntry(
    data: CreatePaymentEntryDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PaymentEntryResponse> {
    // Get company currency
    const [company] = await db
      .select({ defaultCurrency: companies.defaultCurrency })
      .from(companies)
      .where(eq(companies.id, data.companyId))
      .limit(1);
    const companyCurrency = company?.defaultCurrency || 'USD';

    // Run all Frappe business logic validations
    await paymentEntryValidation.validatePaymentEntry(data);

    // Apply Frappe business logic functions
    // 1. Setup party account field (for reference, not used directly in create)
    paymentEntryBusinessLogic.setupPartyAccountField(data);

    // 2. Set amounts (includes all amount calculations)
    const amounts = paymentEntryBusinessLogic.setAmounts(
      data,
      data.references,
      0, // deductionsAmount - would need to calculate from deductions if present
      0  // includedTaxes - would need to calculate from taxes if present
    );

    // 3. Set title
    if (!data.partyName) {
      data.partyName = paymentEntryBusinessLogic.setTitle(data);
    }

    // 4. Set remarks
    if (!data.remarks) {
      data.remarks = paymentEntryBusinessLogic.setRemarks(data, companyCurrency);
    }

    // 5. Set status
    const status = paymentEntryBusinessLogic.setStatus(data, false);

    // Update received amount if calculated
    if (amounts.receivedAmount !== undefined) {
      data.receivedAmount = amounts.receivedAmount;
    }

    // Prepare payment entry data
    const postingDate = new Date(data.postingDate);
    const paymentEntryData = {
      namingSeries: data.namingSeries,
      paymentType: data.paymentType,
      companyId: data.companyId,
      postingDate: postingDate.toISOString().split('T')[0],
      referenceDate: data.referenceDate ? new Date(data.referenceDate).toISOString().split('T')[0] : undefined,
      referenceNo: data.referenceNo,
      clearanceDate: data.clearanceDate ? new Date(data.clearanceDate).toISOString().split('T')[0] : undefined,
      partyType: data.partyType,
      party: data.party,
      partyName: data.partyName,
      modeOfPayment: data.modeOfPayment,
      bankAccount: data.bankAccount,
      partyBankAccount: data.partyBankAccount,
      paidFrom: data.paidFrom,
      paidFromAccountType: data.paidFromAccountType,
      paidFromAccountCurrency: data.paidFromAccountCurrency,
      paidTo: data.paidTo,
      paidToAccountType: data.paidToAccountType,
      paidToAccountCurrency: data.paidToAccountCurrency,
      paidAmount: data.paidAmount ? roundTo(data.paidAmount, 2).toString() : '0',
      paidAmountAfterTax: data.paidAmount ? roundTo(data.paidAmount, 2).toString() : '0',
      receivedAmount: amounts.receivedAmount ? roundTo(amounts.receivedAmount, 2).toString() : '0',
      receivedAmountAfterTax: amounts.receivedAmount ? roundTo(amounts.receivedAmount, 2).toString() : '0',
      sourceExchangeRate: data.sourceExchangeRate ? roundTo(data.sourceExchangeRate, 6).toString() : '1',
      targetExchangeRate: data.targetExchangeRate ? roundTo(data.targetExchangeRate, 6).toString() : '1',
      basePaidAmount: roundTo(amounts.basePaidAmount, 2).toString(),
      basePaidAmountAfterTax: roundTo(amounts.basePaidAmount, 2).toString(),
      baseReceivedAmount: roundTo(amounts.baseReceivedAmount, 2).toString(),
      baseReceivedAmountAfterTax: roundTo(amounts.baseReceivedAmount, 2).toString(),
      totalAllocatedAmount: roundTo(amounts.totalAllocatedAmount, 2).toString(),
      baseTotalAllocatedAmount: roundTo(amounts.baseTotalAllocatedAmount, 2).toString(),
      unallocatedAmount: roundTo(amounts.unallocatedAmount, 2).toString(),
      differenceAmount: roundTo(amounts.differenceAmount, 2).toString(),
      writeOffDifferenceAmount: Math.abs(amounts.differenceAmount) > 0.01, // Will be set based on difference amount calculation
      totalTaxesAndCharges: '0',
      baseTotalTaxesAndCharges: '0',
      costCenterId: data.costCenterId,
      project: data.project,
      remarks: data.remarks,
      status,
      isOpening: data.isOpening || false,
      isActive: true,
    };

    // Create payment entry
    const entry = await paymentEntryRepository.create(
      paymentEntryData,
      (data.references || []).map(ref => ({
        referenceDoctype: ref.referenceDoctype,
        referenceName: ref.referenceName,
        dueDate: ref.dueDate ? new Date(ref.dueDate).toISOString().split('T')[0] : undefined,
        billNo: ref.billNo,
        totalAmount: ref.totalAmount ? roundTo(ref.totalAmount, 2).toString() : '0',
        outstandingAmount: ref.outstandingAmount ? roundTo(ref.outstandingAmount, 2).toString() : '0',
        allocatedAmount: roundTo(ref.allocatedAmount, 2).toString(),
        exchangeRate: ref.exchangeRate ? roundTo(ref.exchangeRate, 6).toString() : '1',
        exchangeGainLoss: ref.exchangeGainLoss ? roundTo(ref.exchangeGainLoss, 2).toString() : '0',
        accountId: ref.accountId,
        accountType: ref.accountType,
        paymentTerm: ref.paymentTerm,
        paymentRequest: ref.paymentRequest,
        advanceVoucherType: ref.advanceVoucherType,
        advanceVoucherNo: ref.advanceVoucherNo,
      }))
    );

    const references = await paymentEntryRepository.findReferencesByPaymentEntryId(entry.id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CREATE',
        entityType: 'PaymentEntry',
        entityId: entry.id,
        description: `Created payment entry: ${entry.paymentType} - ${entry.partyName || entry.party || 'N/A'}`,
        currentData: {
          paymentType: entry.paymentType,
          partyType: entry.partyType,
          party: entry.party,
          partyName: entry.partyName,
          companyId: entry.companyId,
          postingDate: entry.postingDate,
          paidAmount: entry.paidAmount,
          receivedAmount: entry.receivedAmount,
          status: entry.status,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...entry,
      references,
      isActive: entry.isActive ?? true,
    };
  }

  async updatePaymentEntry(
    id: string,
    data: UpdatePaymentEntryDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PaymentEntryResponse> {
    const existingEntry = await paymentEntryRepository.findById(id, false);
    
    if (!existingEntry) {
      throw new NotFoundError('Payment entry not found');
    }

    if (!existingEntry.isActive) {
      throw new ConflictError('Cannot update deleted payment entry');
    }

    if (existingEntry.status === 'Submitted') {
      throw new ConflictError('Cannot update submitted payment entry');
    }

    // Run validations
    const updateData = { ...existingEntry, ...data };
    await paymentEntryValidation.validatePaymentEntry(updateData as CreatePaymentEntryDto, id);

    // Recalculate amounts if needed
    const basePaidAmount = (data.paidAmount ?? parseFloat(existingEntry.paidAmount || '0')) * (data.sourceExchangeRate ?? parseFloat(existingEntry.sourceExchangeRate || '1'));
    const baseReceivedAmount = (data.receivedAmount ?? parseFloat(existingEntry.receivedAmount || '0')) * (data.targetExchangeRate ?? parseFloat(existingEntry.targetExchangeRate || '1'));
    const totalAllocatedAmount = data.references?.reduce((sum, ref) => sum + (ref.allocatedAmount || 0), 0) ?? parseFloat(existingEntry.totalAllocatedAmount || '0');
    const unallocatedAmount = (data.paidAmount ?? data.receivedAmount ?? parseFloat(existingEntry.paidAmount || existingEntry.receivedAmount || '0')) - totalAllocatedAmount;

    const updatePayload: any = {};
    if (data.postingDate) {
      updatePayload.postingDate = new Date(data.postingDate).toISOString().split('T')[0];
    }
    if (data.referenceDate) {
      updatePayload.referenceDate = new Date(data.referenceDate).toISOString().split('T')[0];
    }
    if (data.clearanceDate) {
      updatePayload.clearanceDate = new Date(data.clearanceDate).toISOString().split('T')[0];
    }
    if (data.paidAmount !== undefined) {
      updatePayload.paidAmount = roundTo(data.paidAmount, 2).toString();
      updatePayload.basePaidAmount = roundTo(basePaidAmount, 2).toString();
    }
    if (data.receivedAmount !== undefined) {
      updatePayload.receivedAmount = roundTo(data.receivedAmount, 2).toString();
      updatePayload.baseReceivedAmount = roundTo(baseReceivedAmount, 2).toString();
    }
    if (data.references) {
      updatePayload.totalAllocatedAmount = roundTo(totalAllocatedAmount, 2).toString();
      updatePayload.unallocatedAmount = roundTo(unallocatedAmount, 2).toString();
    }

    // Update payment entry
    const updated = await paymentEntryRepository.update(id, {
      ...data,
      ...updatePayload,
    });

    // Update references if provided
    if (data.references) {
      await paymentEntryRepository.updateReferences(
        id,
        data.references.map(ref => ({
          referenceDoctype: ref.referenceDoctype,
          referenceName: ref.referenceName,
          dueDate: ref.dueDate ? new Date(ref.dueDate).toISOString().split('T')[0] : undefined,
          billNo: ref.billNo,
          totalAmount: ref.totalAmount ? roundTo(ref.totalAmount, 2).toString() : '0',
          outstandingAmount: ref.outstandingAmount ? roundTo(ref.outstandingAmount, 2).toString() : '0',
          allocatedAmount: roundTo(ref.allocatedAmount, 2).toString(),
          exchangeRate: ref.exchangeRate ? roundTo(ref.exchangeRate, 6).toString() : '1',
          exchangeGainLoss: ref.exchangeGainLoss ? roundTo(ref.exchangeGainLoss, 2).toString() : '0',
          accountId: ref.accountId,
          accountType: ref.accountType,
          paymentTerm: ref.paymentTerm,
          paymentRequest: ref.paymentRequest,
          advanceVoucherType: ref.advanceVoucherType,
          advanceVoucherNo: ref.advanceVoucherNo,
        }))
      );
    }

    const references = await paymentEntryRepository.findReferencesByPaymentEntryId(id);

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'PaymentEntry',
        id,
        {
          paymentType: existingEntry.paymentType,
          paidAmount: existingEntry.paidAmount,
          receivedAmount: existingEntry.receivedAmount,
          status: existingEntry.status,
        },
        {
          paymentType: updated.paymentType,
          paidAmount: updated.paidAmount,
          receivedAmount: updated.receivedAmount,
          status: updated.status,
        },
        `Updated payment entry: ${updated.partyName || updated.party || 'N/A'}`,
        undefined,
        ipAddress,
        userAgent
      );
    }

    return {
      ...updated,
      references,
      isActive: updated.isActive ?? true,
    };
  }

  async deletePaymentEntry(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PaymentEntryResponse> {
    const entry = await paymentEntryRepository.findById(id, false);
    
    if (!entry) {
      throw new NotFoundError('Payment entry not found');
    }

    if (!entry.isActive) {
      throw new ConflictError('Payment entry is already deleted');
    }

    if (entry.status === 'Submitted') {
      throw new ConflictError('Cannot delete submitted payment entry. Cancel it first.');
    }

    // Soft delete
    const deleted = await paymentEntryRepository.delete(id);
    const references = await paymentEntryRepository.findReferencesByPaymentEntryId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'DELETE',
        entityType: 'PaymentEntry',
        entityId: id,
        description: `Deleted payment entry: ${entry.partyName || entry.party || 'N/A'}`,
        currentData: {
          paymentType: entry.paymentType,
          party: entry.party,
          paidAmount: entry.paidAmount,
          receivedAmount: entry.receivedAmount,
          status: entry.status,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...deleted,
      references,
      isActive: false,
    };
  }

  async submitPaymentEntry(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PaymentEntryResponse> {
    const entry = await paymentEntryRepository.findById(id, false);
    
    if (!entry) {
      throw new NotFoundError('Payment entry not found');
    }

    if (!entry.isActive) {
      throw new ConflictError('Cannot submit deleted payment entry');
    }

    if (entry.status === 'Submitted') {
      throw new ConflictError('Payment entry is already submitted');
    }

    if (entry.status === 'Cancelled') {
      throw new ConflictError('Cannot submit cancelled payment entry');
    }

    // Validate difference amount must be zero
    const differenceAmount = parseFloat(entry.differenceAmount || '0');
    if (Math.abs(differenceAmount) > 0.01) {
      throw new UnprocessableEntityError(`Difference Amount must be zero. Current difference: ${differenceAmount}`);
    }

    // Create GL entries
    await this.createGLEntries(entry);

    // Update status to Submitted
    const submitted = await paymentEntryRepository.submit(id);
    const references = await paymentEntryRepository.findReferencesByPaymentEntryId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'SUBMIT',
        entityType: 'PaymentEntry',
        entityId: id,
        description: `Submitted payment entry: ${entry.partyName || entry.party || 'N/A'}`,
        currentData: {
          paymentType: entry.paymentType,
          party: entry.party,
          paidAmount: entry.paidAmount,
          receivedAmount: entry.receivedAmount,
          status: 'Submitted',
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...submitted,
      references,
      isActive: submitted.isActive ?? true,
    };
  }

  async cancelPaymentEntry(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<PaymentEntryResponse> {
    const entry = await paymentEntryRepository.findById(id, false);
    
    if (!entry) {
      throw new NotFoundError('Payment entry not found');
    }

    if (entry.status !== 'Submitted') {
      throw new ConflictError('Only submitted payment entries can be cancelled');
    }

    // Cancel GL entries
    await glEntryService.cancelGLEntries('Payment Entry', id);

    // Update status to Cancelled
    const cancelled = await paymentEntryRepository.cancel(id);
    const references = await paymentEntryRepository.findReferencesByPaymentEntryId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CANCEL',
        entityType: 'PaymentEntry',
        entityId: id,
        description: `Cancelled payment entry: ${entry.partyName || entry.party || 'N/A'}`,
        currentData: {
          paymentType: entry.paymentType,
          party: entry.party,
          paidAmount: entry.paidAmount,
          receivedAmount: entry.receivedAmount,
          status: 'Cancelled',
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...cancelled,
      references,
      isActive: cancelled.isActive ?? true,
    };
  }

  /**
   * Create GL entries for payment entry
   */
  private async createGLEntries(entry: any): Promise<void> {
    const glEntries: NewGLEntry[] = [];
    const postingDate = entry.postingDate;
    const companyId = entry.companyId;
    
    // Fetch references if not already loaded
    let references = entry.references;
    if (!references) {
      references = await paymentEntryRepository.findReferencesByPaymentEntryId(entry.id);
    }

    if (entry.paymentType === 'Pay') {
      // Pay: Debit Party Account (Payable), Credit Bank/Cash
      if (entry.paidFrom) {
        glEntries.push({
          accountId: entry.paidFrom,
          companyId,
          postingDate,
          voucherType: 'Payment Entry',
          voucherNo: entry.id,
          debit: entry.basePaidAmount || '0',
          credit: '0',
          costCenterId: entry.costCenterId || undefined,
          project: entry.project || undefined,
          partyType: entry.partyType || undefined,
          party: entry.party || undefined,
          againstVoucherType: references?.[0]?.referenceDoctype || undefined,
          againstVoucher: references?.[0]?.referenceName || undefined,
          remarks: entry.remarks || undefined,
        });
      }

      if (entry.paidTo) {
        glEntries.push({
          accountId: entry.paidTo,
          companyId,
          postingDate,
          voucherType: 'Payment Entry',
          voucherNo: entry.id,
          debit: '0',
          credit: entry.basePaidAmount || '0',
          costCenterId: entry.costCenterId || undefined,
          project: entry.project || undefined,
          remarks: entry.remarks || undefined,
        });
      }
    } else if (entry.paymentType === 'Receive') {
      // Receive: Debit Bank/Cash, Credit Party Account (Receivable)
      if (entry.paidFrom) {
        glEntries.push({
          accountId: entry.paidFrom,
          companyId,
          postingDate,
          voucherType: 'Payment Entry',
          voucherNo: entry.id,
          debit: entry.baseReceivedAmount || '0',
          credit: '0',
          costCenterId: entry.costCenterId || undefined,
          project: entry.project || undefined,
          remarks: entry.remarks || undefined,
        });
      }

      if (entry.paidTo) {
        glEntries.push({
          accountId: entry.paidTo,
          companyId,
          postingDate,
          voucherType: 'Payment Entry',
          voucherNo: entry.id,
          debit: '0',
          credit: entry.baseReceivedAmount || '0',
          costCenterId: entry.costCenterId || undefined,
          project: entry.project || undefined,
          partyType: entry.partyType || undefined,
          party: entry.party || undefined,
          againstVoucherType: references?.[0]?.referenceDoctype || undefined,
          againstVoucher: references?.[0]?.referenceName || undefined,
          remarks: entry.remarks || undefined,
        });
      }
    } else if (entry.paymentType === 'Internal Transfer') {
      // Internal Transfer: Debit Paid To, Credit Paid From
      if (entry.paidTo) {
        glEntries.push({
          accountId: entry.paidTo,
          companyId,
          postingDate,
          voucherType: 'Payment Entry',
          voucherNo: entry.id,
          debit: entry.basePaidAmount || '0',
          credit: '0',
          costCenterId: entry.costCenterId || undefined,
          project: entry.project || undefined,
          remarks: entry.remarks || undefined,
        });
      }

      if (entry.paidFrom) {
        glEntries.push({
          accountId: entry.paidFrom,
          companyId,
          postingDate,
          voucherType: 'Payment Entry',
          voucherNo: entry.id,
          debit: '0',
          credit: entry.basePaidAmount || '0',
          costCenterId: entry.costCenterId || undefined,
          project: entry.project || undefined,
          remarks: entry.remarks || undefined,
        });
      }
    }

    // Create GL entries
    if (glEntries.length > 0) {
      await glEntryService.createGLEntries(glEntries);
    }
  }
}

export const paymentEntryService = new PaymentEntryService();

