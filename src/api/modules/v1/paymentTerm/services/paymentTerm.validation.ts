import { CreatePaymentTermDto, UpdatePaymentTermDto } from '../types/paymentTerm.types';
import { UnprocessableEntityError, ConflictError } from '../../../../../shared/utils/errors';
import { paymentTermRepository } from '../repositories/paymentTerm.repository';

export class PaymentTermValidation {
  /**
   * Main validation method - validates all Frappe business rules
   */
  async validatePaymentTerm(
    data: CreatePaymentTermDto | UpdatePaymentTermDto,
    paymentTermId?: string
  ): Promise<void> {
    // Validate invoice portion
    this.validateInvoicePortion(data);

    // Validate due date fields
    this.validateDueDateFields(data);

    // Validate discount fields
    this.validateDiscountFields(data);

    // Validate unique name
    if (data.paymentTermName) {
      await this.validateUniqueName(data.paymentTermName, paymentTermId);
    }
  }

  /**
   * Validate invoice portion is between 0 and 100
   */
  private validateInvoicePortion(data: CreatePaymentTermDto | UpdatePaymentTermDto): void {
    if (data.invoicePortion !== undefined) {
      const portion = typeof data.invoicePortion === 'string' ? parseFloat(data.invoicePortion) : data.invoicePortion;
      if (portion < 0 || portion > 100) {
        throw new UnprocessableEntityError('Invoice Portion must be between 0 and 100');
      }
    }
  }

  /**
   * Validate due date fields based on due_date_based_on
   */
  private validateDueDateFields(data: CreatePaymentTermDto | UpdatePaymentTermDto): void {
    if (!data.dueDateBasedOn) {
      return;
    }

    if (
      data.dueDateBasedOn === 'Day(s) after invoice date' ||
      data.dueDateBasedOn === 'Day(s) after the end of the invoice month'
    ) {
      if (data.creditDays === undefined || data.creditDays === null) {
        throw new UnprocessableEntityError('Credit Days is required when Due Date Based On is "Day(s) after invoice date" or "Day(s) after the end of the invoice month"');
      }
      if (data.creditDays < 0) {
        throw new UnprocessableEntityError('Credit Days must be greater than or equal to 0');
      }
    } else if (data.dueDateBasedOn === 'Month(s) after the end of the invoice month') {
      if (data.creditMonths === undefined || data.creditMonths === null) {
        throw new UnprocessableEntityError('Credit Months is required when Due Date Based On is "Month(s) after the end of the invoice month"');
      }
      if (data.creditMonths < 0) {
        throw new UnprocessableEntityError('Credit Months must be greater than or equal to 0');
      }
    }
  }

  /**
   * Validate discount fields
   */
  private validateDiscountFields(data: CreatePaymentTermDto | UpdatePaymentTermDto): void {
    if (data.discount !== undefined && data.discount !== null) {
      const discount = typeof data.discount === 'string' ? parseFloat(data.discount) : data.discount;
      if (discount < 0) {
        throw new UnprocessableEntityError('Discount must be greater than or equal to 0');
      }

      if (data.discountType === 'Percentage' && discount > 100) {
        throw new UnprocessableEntityError('Discount Percentage cannot exceed 100');
      }

      // If discount is provided, discount validity fields should be set
      if (!data.discountValidityBasedOn) {
        (data as any).discountValidityBasedOn = 'Day(s) after invoice date';
      }
      if (data.discountValidity === undefined || data.discountValidity === null) {
        throw new UnprocessableEntityError('Discount Validity is required when Discount is provided');
      }
      if (data.discountValidity < 0) {
        throw new UnprocessableEntityError('Discount Validity must be greater than or equal to 0');
      }
    }
  }

  /**
   * Validate unique payment term name
   */
  private async validateUniqueName(paymentTermName: string, excludeId?: string): Promise<void> {
    const existing = await paymentTermRepository.findByName(paymentTermName, excludeId);
    if (existing) {
      throw new ConflictError(`Payment Term with name "${paymentTermName}" already exists`);
    }
  }
}

export const paymentTermValidation = new PaymentTermValidation();

