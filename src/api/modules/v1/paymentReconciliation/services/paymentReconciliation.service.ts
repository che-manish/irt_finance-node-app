import { paymentReconciliationRepository } from '../repositories/paymentReconciliation.repository';
import {
  CreatePaymentReconciliationDto,
  UpdatePaymentReconciliationDto,
  PaymentReconciliationResponse,
  GetPaymentReconciliationsQuery,
  CreatePaymentReconciliationAllocationDto,
} from '../types/paymentReconciliation.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { paymentReconciliationValidation } from './paymentReconciliation.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import {
  NewPaymentReconciliationInvoice,
  NewPaymentReconciliationPayment,
  NewPaymentReconciliationAllocation,
} from '../../../../../db/schema';
import { paymentReconciliationBusinessLogic } from './paymentReconciliation.businessLogic';

export class PaymentReconciliationService {
  /**
   * Get all payment reconciliations with filters
   */
  async getAllPaymentReconciliations(filters?: GetPaymentReconciliationsQuery): Promise<{
    data: PaymentReconciliationResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await paymentReconciliationRepository.findAll(filters);

    // Fetch child records for each payment reconciliation
    const paymentReconciliationsWithChildren = await Promise.all(
      result.data.map(async (pr) => {
        const [invoices, payments, allocations] = await Promise.all([
          paymentReconciliationRepository.findInvoicesByPaymentReconciliationId(pr.id),
          paymentReconciliationRepository.findPaymentsByPaymentReconciliationId(pr.id),
          paymentReconciliationRepository.findAllocationsByPaymentReconciliationId(pr.id),
        ]);

        return {
          ...pr,
          minimumInvoiceAmount: pr.minimumInvoiceAmount || '0',
          maximumInvoiceAmount: pr.maximumInvoiceAmount || '0',
          minimumPaymentAmount: pr.minimumPaymentAmount || '0',
          maximumPaymentAmount: pr.maximumPaymentAmount || '0',
          invoices,
          payments,
          allocations,
        } as PaymentReconciliationResponse;
      })
    );

    return {
      data: paymentReconciliationsWithChildren,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get payment reconciliation by ID
   */
  async getPaymentReconciliationById(id: string): Promise<PaymentReconciliationResponse> {
    const paymentReconciliation = await paymentReconciliationRepository.findById(id);
    if (!paymentReconciliation) {
      throw new NotFoundError(`Payment Reconciliation ${id} not found`);
    }

    const [invoices, payments, allocations] = await Promise.all([
      paymentReconciliationRepository.findInvoicesByPaymentReconciliationId(paymentReconciliation.id),
      paymentReconciliationRepository.findPaymentsByPaymentReconciliationId(paymentReconciliation.id),
      paymentReconciliationRepository.findAllocationsByPaymentReconciliationId(paymentReconciliation.id),
    ]);

    return {
      ...paymentReconciliation,
      minimumInvoiceAmount: paymentReconciliation.minimumInvoiceAmount || '0',
      maximumInvoiceAmount: paymentReconciliation.maximumInvoiceAmount || '0',
      minimumPaymentAmount: paymentReconciliation.minimumPaymentAmount || '0',
      maximumPaymentAmount: paymentReconciliation.maximumPaymentAmount || '0',
      invoices,
      payments,
      allocations,
    };
  }

  /**
   * Create payment reconciliation
   */
  async createPaymentReconciliation(
    data: CreatePaymentReconciliationDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PaymentReconciliationResponse> {
    // Validate payment reconciliation data
    await paymentReconciliationValidation.validatePaymentReconciliation(data);
    paymentReconciliationValidation.validateDateRanges(data);
    paymentReconciliationValidation.validateAmountRanges(data);
    await paymentReconciliationValidation.validateDefaultAdvanceAccount(data);

    // Prepare child records (paymentReconciliationId will be set by repository)
    const invoices: NewPaymentReconciliationInvoice[] | undefined = data.invoices && data.invoices.length > 0
      ? data.invoices.map((inv) => ({
          paymentReconciliationId: '', // Will be set by repository
          invoiceType: inv.invoiceType || null,
          invoiceNumber: inv.invoiceNumber || null,
          invoiceDate: inv.invoiceDate || null,
          amount: inv.amount ? String(inv.amount) : null,
          outstandingAmount: inv.outstandingAmount ? String(inv.outstandingAmount) : null,
          currency: inv.currency || null,
          exchangeRate: inv.exchangeRate ? String(inv.exchangeRate) : null,
        } as NewPaymentReconciliationInvoice))
      : undefined;

    const payments: NewPaymentReconciliationPayment[] | undefined = data.payments && data.payments.length > 0
      ? data.payments.map((pay) => ({
          paymentReconciliationId: '', // Will be set by repository
          referenceType: pay.referenceType || null,
          referenceName: pay.referenceName || null,
          referenceRow: pay.referenceRow || null,
          postingDate: pay.postingDate || null,
          isAdvance: pay.isAdvance ?? false,
          amount: pay.amount ? String(pay.amount) : null,
          differenceAmount: pay.differenceAmount ? String(pay.differenceAmount) : null,
          currency: pay.currency || null,
          exchangeRate: pay.exchangeRate ? String(pay.exchangeRate) : null,
          costCenterId: pay.costCenterId || null,
          remarks: pay.remarks || null,
        } as NewPaymentReconciliationPayment))
      : undefined;

    const allocations: NewPaymentReconciliationAllocation[] | undefined = data.allocations && data.allocations.length > 0
      ? data.allocations.map((alloc) => ({
          paymentReconciliationId: '', // Will be set by repository
          invoiceType: alloc.invoiceType || null,
          invoiceNumber: alloc.invoiceNumber || null,
          invoiceDate: alloc.invoiceDate || null,
          invoiceAmount: alloc.invoiceAmount ? String(alloc.invoiceAmount) : null,
          invoiceOutstandingAmount: alloc.invoiceOutstandingAmount ? String(alloc.invoiceOutstandingAmount) : null,
          referenceType: alloc.referenceType || null,
          referenceName: alloc.referenceName || null,
          referenceRow: alloc.referenceRow || null,
          allocatedAmount: alloc.allocatedAmount ? String(alloc.allocatedAmount) : null,
          differenceAmount: alloc.differenceAmount ? String(alloc.differenceAmount) : null,
          differenceAccountId: alloc.differenceAccountId || null,
          gainLossPostingDate: alloc.gainLossPostingDate || null,
          debitOrCreditNotePostingDate: alloc.debitOrCreditNotePostingDate || null,
          costCenterId: alloc.costCenterId || null,
          remarks: alloc.remarks || null,
        } as NewPaymentReconciliationAllocation))
      : undefined;

    // Create payment reconciliation
    const paymentReconciliation = await paymentReconciliationRepository.create(
      {
        companyId: data.companyId,
        partyType: data.partyType,
        party: data.party,
        receivablePayableAccountId: data.receivablePayableAccountId,
        defaultAdvanceAccountId: data.defaultAdvanceAccountId,
        bankCashAccountId: data.bankCashAccountId,
        costCenterId: data.costCenterId,
        project: data.project,
        fromInvoiceDate: data.fromInvoiceDate,
        toInvoiceDate: data.toInvoiceDate,
        fromPaymentDate: data.fromPaymentDate,
        toPaymentDate: data.toPaymentDate,
        minimumInvoiceAmount: data.minimumInvoiceAmount ? String(data.minimumInvoiceAmount) : '0',
        maximumInvoiceAmount: data.maximumInvoiceAmount ? String(data.maximumInvoiceAmount) : '0',
        minimumPaymentAmount: data.minimumPaymentAmount ? String(data.minimumPaymentAmount) : '0',
        maximumPaymentAmount: data.maximumPaymentAmount ? String(data.maximumPaymentAmount) : '0',
        invoiceLimit: data.invoiceLimit || 100,
        paymentLimit: data.paymentLimit || 100,
        status: 'Draft',
        remarks: data.remarks,
        isActive: true,
        createdBy: userId,
        updatedBy: userId,
      },
      invoices,
      payments,
      allocations
    );

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Payment Reconciliation',
        paymentReconciliation.id,
        `Created Payment Reconciliation: ${data.partyType} - ${data.party}`,
        { ...data }
      );
    }

    const [invoicesResult, paymentsResult, allocationsResult] = await Promise.all([
      paymentReconciliationRepository.findInvoicesByPaymentReconciliationId(paymentReconciliation.id),
      paymentReconciliationRepository.findPaymentsByPaymentReconciliationId(paymentReconciliation.id),
      paymentReconciliationRepository.findAllocationsByPaymentReconciliationId(paymentReconciliation.id),
    ]);

    return {
      ...paymentReconciliation,
      minimumInvoiceAmount: paymentReconciliation.minimumInvoiceAmount || '0',
      maximumInvoiceAmount: paymentReconciliation.maximumInvoiceAmount || '0',
      minimumPaymentAmount: paymentReconciliation.minimumPaymentAmount || '0',
      maximumPaymentAmount: paymentReconciliation.maximumPaymentAmount || '0',
      invoices: invoicesResult,
      payments: paymentsResult,
      allocations: allocationsResult,
    };
  }

  /**
   * Update payment reconciliation
   */
  async updatePaymentReconciliation(
    id: string,
    data: UpdatePaymentReconciliationDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PaymentReconciliationResponse> {
    // Check if payment reconciliation exists
    const existing = await paymentReconciliationRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Payment Reconciliation ${id} not found`);
    }

    // Validate payment reconciliation data
    await paymentReconciliationValidation.validatePaymentReconciliation(data, id);
    paymentReconciliationValidation.validateDateRanges(data);
    paymentReconciliationValidation.validateAmountRanges(data);
    await paymentReconciliationValidation.validateDefaultAdvanceAccount(data);

    // Get previous data for activity log
    const previousData = { ...existing };

    // Prepare child records (paymentReconciliationId will be set by repository)
    const invoices: NewPaymentReconciliationInvoice[] | undefined = data.invoices && data.invoices.length > 0
      ? data.invoices.map((inv) => ({
          paymentReconciliationId: id, // Will be set correctly by repository
          invoiceType: inv.invoiceType || null,
          invoiceNumber: inv.invoiceNumber || null,
          invoiceDate: inv.invoiceDate || null,
          amount: inv.amount ? String(inv.amount) : null,
          outstandingAmount: inv.outstandingAmount ? String(inv.outstandingAmount) : null,
          currency: inv.currency || null,
          exchangeRate: inv.exchangeRate ? String(inv.exchangeRate) : null,
        } as NewPaymentReconciliationInvoice))
      : undefined;

    const payments: NewPaymentReconciliationPayment[] | undefined = data.payments && data.payments.length > 0
      ? data.payments.map((pay) => ({
          paymentReconciliationId: id, // Will be set correctly by repository
          referenceType: pay.referenceType || null,
          referenceName: pay.referenceName || null,
          referenceRow: pay.referenceRow || null,
          postingDate: pay.postingDate || null,
          isAdvance: pay.isAdvance ?? false,
          amount: pay.amount ? String(pay.amount) : null,
          differenceAmount: pay.differenceAmount ? String(pay.differenceAmount) : null,
          currency: pay.currency || null,
          exchangeRate: pay.exchangeRate ? String(pay.exchangeRate) : null,
          costCenterId: pay.costCenterId || null,
          remarks: pay.remarks || null,
        } as NewPaymentReconciliationPayment))
      : undefined;

    const allocations: NewPaymentReconciliationAllocation[] | undefined = data.allocations && data.allocations.length > 0
      ? data.allocations.map((alloc) => ({
          paymentReconciliationId: id, // Will be set correctly by repository
          invoiceType: alloc.invoiceType || null,
          invoiceNumber: alloc.invoiceNumber || null,
          invoiceDate: alloc.invoiceDate || null,
          invoiceAmount: alloc.invoiceAmount ? String(alloc.invoiceAmount) : null,
          invoiceOutstandingAmount: alloc.invoiceOutstandingAmount ? String(alloc.invoiceOutstandingAmount) : null,
          referenceType: alloc.referenceType || null,
          referenceName: alloc.referenceName || null,
          referenceRow: alloc.referenceRow || null,
          allocatedAmount: alloc.allocatedAmount ? String(alloc.allocatedAmount) : null,
          differenceAmount: alloc.differenceAmount ? String(alloc.differenceAmount) : null,
          differenceAccountId: alloc.differenceAccountId || null,
          gainLossPostingDate: alloc.gainLossPostingDate || null,
          debitOrCreditNotePostingDate: alloc.debitOrCreditNotePostingDate || null,
          costCenterId: alloc.costCenterId || null,
          remarks: alloc.remarks || null,
        } as NewPaymentReconciliationAllocation))
      : undefined;

    // Update payment reconciliation
    const paymentReconciliation = await paymentReconciliationRepository.update(
      id,
      {
        companyId: data.companyId,
        partyType: data.partyType,
        party: data.party,
        receivablePayableAccountId: data.receivablePayableAccountId,
        defaultAdvanceAccountId: data.defaultAdvanceAccountId,
        bankCashAccountId: data.bankCashAccountId,
        costCenterId: data.costCenterId,
        project: data.project,
        fromInvoiceDate: data.fromInvoiceDate,
        toInvoiceDate: data.toInvoiceDate,
        fromPaymentDate: data.fromPaymentDate,
        toPaymentDate: data.toPaymentDate,
        minimumInvoiceAmount: data.minimumInvoiceAmount ? String(data.minimumInvoiceAmount) : undefined,
        maximumInvoiceAmount: data.maximumInvoiceAmount ? String(data.maximumInvoiceAmount) : undefined,
        minimumPaymentAmount: data.minimumPaymentAmount ? String(data.minimumPaymentAmount) : undefined,
        maximumPaymentAmount: data.maximumPaymentAmount ? String(data.maximumPaymentAmount) : undefined,
        invoiceLimit: data.invoiceLimit,
        paymentLimit: data.paymentLimit,
        status: data.status,
        remarks: data.remarks,
        updatedBy: userId,
      },
      invoices,
      payments,
      allocations
    );

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Payment Reconciliation',
        paymentReconciliation.id,
        previousData,
        paymentReconciliation,
        `Updated Payment Reconciliation: ${paymentReconciliation.partyType} - ${paymentReconciliation.party}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    const [invoicesResult, paymentsResult, allocationsResult] = await Promise.all([
      paymentReconciliationRepository.findInvoicesByPaymentReconciliationId(paymentReconciliation.id),
      paymentReconciliationRepository.findPaymentsByPaymentReconciliationId(paymentReconciliation.id),
      paymentReconciliationRepository.findAllocationsByPaymentReconciliationId(paymentReconciliation.id),
    ]);

    return {
      ...paymentReconciliation,
      minimumInvoiceAmount: paymentReconciliation.minimumInvoiceAmount || '0',
      maximumInvoiceAmount: paymentReconciliation.maximumInvoiceAmount || '0',
      minimumPaymentAmount: paymentReconciliation.minimumPaymentAmount || '0',
      maximumPaymentAmount: paymentReconciliation.maximumPaymentAmount || '0',
      invoices: invoicesResult,
      payments: paymentsResult,
      allocations: allocationsResult,
    };
  }

  /**
   * Delete payment reconciliation (soft delete)
   */
  async deletePaymentReconciliation(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; partyType: string; party: string }> {
    // Check if payment reconciliation exists
    const paymentReconciliation = await paymentReconciliationRepository.findById(id);
    if (!paymentReconciliation) {
      throw new NotFoundError(`Payment Reconciliation ${id} not found`);
    }

    // Soft delete payment reconciliation
    await paymentReconciliationRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Payment Reconciliation',
        paymentReconciliation.id,
        `Deleted Payment Reconciliation: ${paymentReconciliation.partyType} - ${paymentReconciliation.party}`,
        paymentReconciliation
      );
    }

    return {
      id: paymentReconciliation.id,
      partyType: paymentReconciliation.partyType,
      party: paymentReconciliation.party,
    };
  }

  /**
   * Auto-allocate payments to invoices
   * Uses business logic to match and allocate payments
   */
  async autoAllocatePayments(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PaymentReconciliationResponse> {
    const paymentReconciliation = await this.getPaymentReconciliationById(id);

    // Convert invoices and payments to business logic format
    const invoices = (paymentReconciliation.invoices || []).map(inv => ({
      invoiceType: inv.invoiceType || '',
      invoiceNumber: inv.invoiceNumber || '',
      amount: parseFloat(inv.amount || '0'),
      outstandingAmount: parseFloat(inv.outstandingAmount || '0'),
      currency: inv.currency || 'USD',
      exchangeRate: parseFloat(inv.exchangeRate || '1'),
    }));

    const payments = (paymentReconciliation.payments || []).map(pay => ({
      referenceType: pay.referenceType || '',
      referenceName: pay.referenceName || '',
      amount: parseFloat(pay.amount || '0'),
      outstandingAmount: parseFloat(pay.amount || '0'), // Assuming full amount is outstanding
      currency: pay.currency || 'USD',
      exchangeRate: parseFloat(pay.exchangeRate || '1'),
    }));

    // Use business logic to allocate
    const allocations = paymentReconciliationBusinessLogic.allocatePayments(invoices, payments);

    // Convert allocations back to DTO format
    const allocationDtos: CreatePaymentReconciliationAllocationDto[] = allocations.map(alloc => ({
      invoiceType: alloc.invoiceType,
      invoiceNumber: alloc.invoiceNumber,
      invoiceDate: undefined,
      invoiceAmount: undefined,
      invoiceOutstandingAmount: undefined,
      referenceType: alloc.referenceType,
      referenceName: alloc.referenceName,
      referenceRow: undefined,
      allocatedAmount: alloc.allocatedAmount,
      differenceAmount: alloc.differenceAmount,
      differenceAccountId: undefined,
      gainLossPostingDate: undefined,
      debitOrCreditNotePostingDate: undefined,
      costCenterId: undefined,
      remarks: undefined,
    }));

    // Update payment reconciliation with allocations
    return this.updatePaymentReconciliation(
      id,
      { allocations: allocationDtos },
      userId,
      _ipAddress,
      _userAgent
    );
  }

  /**
   * Reconcile payment reconciliation
   */
  async reconcilePaymentReconciliation(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PaymentReconciliationResponse> {
    const paymentReconciliation = await this.updatePaymentReconciliation(
      id,
      { status: 'Reconciled' },
      userId,
      _ipAddress,
      _userAgent
    );

    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Payment Reconciliation',
        paymentReconciliation.id,
        { ...paymentReconciliation, status: 'Draft' },
        paymentReconciliation,
        `Reconciled Payment Reconciliation: ${paymentReconciliation.partyType} - ${paymentReconciliation.party}`,
        { status: 'Reconciled' },
        _ipAddress,
        _userAgent
      );
    }

    return paymentReconciliation;
  }
}

export const paymentReconciliationService = new PaymentReconciliationService();

