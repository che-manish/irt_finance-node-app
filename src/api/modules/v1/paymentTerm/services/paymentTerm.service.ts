import { paymentTermRepository } from '../repositories/paymentTerm.repository';
import { CreatePaymentTermDto, UpdatePaymentTermDto, PaymentTermResponse, GetPaymentTermsQuery } from '../types/paymentTerm.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { paymentTermValidation } from './paymentTerm.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { paymentTermBusinessLogic, PaymentScheduleItem } from './paymentTerm.businessLogic';

export class PaymentTermService {
  /**
   * Get all payment terms with filters
   */
  async getAllPaymentTerms(filters?: GetPaymentTermsQuery): Promise<{
    data: PaymentTermResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await paymentTermRepository.findAll(filters);
    return {
      data: result.data.map((term) => ({
        ...term,
        invoicePortion: term.invoicePortion || '0',
        discount: term.discount || null,
      })),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get payment term by ID
   */
  async getPaymentTermById(id: string): Promise<PaymentTermResponse> {
    const paymentTerm = await paymentTermRepository.findById(id);
    if (!paymentTerm) {
      throw new NotFoundError(`Payment Term ${id} not found`);
    }

    return {
      ...paymentTerm,
      invoicePortion: paymentTerm.invoicePortion || '0',
      discount: paymentTerm.discount || null,
    };
  }

  /**
   * Create payment term
   */
  async createPaymentTerm(
    data: CreatePaymentTermDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PaymentTermResponse> {
    // Validate payment term data
    await paymentTermValidation.validatePaymentTerm(data);

    // Create payment term
    const paymentTerm = await paymentTermRepository.create({
      paymentTermName: data.paymentTermName,
      invoicePortion: String(data.invoicePortion),
      modeOfPayment: data.modeOfPayment,
      dueDateBasedOn: data.dueDateBasedOn,
      creditDays: data.creditDays,
      creditMonths: data.creditMonths,
      discountType: data.discountType || 'Percentage',
      discount: data.discount ? String(data.discount) : null,
      discountValidityBasedOn: data.discountValidityBasedOn,
      discountValidity: data.discountValidity,
      description: data.description,
      isActive: true,
      createdBy: userId,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Payment Term',
        paymentTerm.id,
        `Created Payment Term: ${paymentTerm.paymentTermName}`,
        { ...data }
      );
    }

    return {
      ...paymentTerm,
      invoicePortion: paymentTerm.invoicePortion || '0',
      discount: paymentTerm.discount || null,
    };
  }

  /**
   * Update payment term
   */
  async updatePaymentTerm(
    id: string,
    data: UpdatePaymentTermDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PaymentTermResponse> {
    // Check if payment term exists
    const existing = await paymentTermRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Payment Term ${id} not found`);
    }

    // Validate payment term data
    await paymentTermValidation.validatePaymentTerm(data, id);

    // Get previous data for activity log
    const previousData = { ...existing };

    // Update payment term
    const paymentTerm = await paymentTermRepository.update(id, {
      paymentTermName: data.paymentTermName,
      invoicePortion: data.invoicePortion ? String(data.invoicePortion) : undefined,
      modeOfPayment: data.modeOfPayment,
      dueDateBasedOn: data.dueDateBasedOn,
      creditDays: data.creditDays,
      creditMonths: data.creditMonths,
      discountType: data.discountType,
      discount: data.discount !== undefined ? (data.discount ? String(data.discount) : null) : undefined,
      discountValidityBasedOn: data.discountValidityBasedOn,
      discountValidity: data.discountValidity,
      description: data.description,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Payment Term',
        paymentTerm.id,
        previousData,
        paymentTerm,
        `Updated Payment Term: ${paymentTerm.paymentTermName}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return {
      ...paymentTerm,
      invoicePortion: paymentTerm.invoicePortion || '0',
      discount: paymentTerm.discount || null,
    };
  }

  /**
   * Calculate payment term details
   * Uses business logic to calculate amounts and dates
   */
  calculatePaymentTermDetails(
    term: PaymentTermResponse,
    postingDate: string,
    grandTotal: number,
    baseGrandTotal: number,
    billDate?: string
  ): PaymentScheduleItem {
    return paymentTermBusinessLogic.calculatePaymentTermDetails(
      term,
      postingDate,
      grandTotal,
      baseGrandTotal,
      billDate
    );
  }

  /**
   * Get payment schedule from payment terms
   * Uses business logic to generate payment schedule
   */
  getPaymentSchedule(
    terms: PaymentTermResponse[],
    postingDate: string,
    grandTotal: number,
    baseGrandTotal: number,
    billDate?: string
  ): PaymentScheduleItem[] {
    return paymentTermBusinessLogic.getPaymentSchedule(
      terms,
      postingDate,
      grandTotal,
      baseGrandTotal,
      billDate
    );
  }

  /**
   * Calculate due date for a payment term
   */
  calculateDueDate(
    term: PaymentTermResponse,
    baseDate: string
  ): string {
    return paymentTermBusinessLogic.calculateDueDate(term, baseDate);
  }

  /**
   * Calculate discount date for a payment term
   */
  calculateDiscountDate(
    term: PaymentTermResponse,
    baseDate: string
  ): string {
    return paymentTermBusinessLogic.calculateDiscountDate(term, baseDate);
  }

  /**
   * Delete payment term (soft delete)
   */
  async deletePaymentTerm(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; paymentTermName: string }> {
    // Check if payment term exists
    const paymentTerm = await paymentTermRepository.findById(id);
    if (!paymentTerm) {
      throw new NotFoundError(`Payment Term ${id} not found`);
    }

    // Soft delete payment term
    await paymentTermRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Payment Term',
        paymentTerm.id,
        `Deleted Payment Term: ${paymentTerm.paymentTermName}`,
        paymentTerm
      );
    }

    return {
      id: paymentTerm.id,
      paymentTermName: paymentTerm.paymentTermName,
    };
  }
}

export const paymentTermService = new PaymentTermService();

