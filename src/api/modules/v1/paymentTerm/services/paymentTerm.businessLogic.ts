/**
 * Payment Terms Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { PaymentTermResponse } from '../types/paymentTerm.types';

export interface PaymentScheduleItem {
  paymentTerm: string;
  description?: string;
  invoicePortion: number;
  paymentAmount: number;
  basePaymentAmount: number;
  dueDate: string;
  discountDate?: string;
  discountType?: 'Percentage' | 'Amount';
  discount?: number;
  outstanding: number;
  baseOutstanding: number;
}

export class PaymentTermBusinessLogic {
  /**
   * Replicate Frappe's get_payment_term_details()
   * Gets payment term details with calculated amounts and dates
   */
  calculatePaymentTermDetails(
    term: PaymentTermResponse,
    postingDate: string,
    grandTotal: number,
    baseGrandTotal: number,
    billDate?: string
  ): PaymentScheduleItem {
    const invoicePortion = parseFloat(term.invoicePortion || '0');
    const paymentAmount = (invoicePortion * grandTotal) / 100;
    const basePaymentAmount = (invoicePortion * baseGrandTotal) / 100;

    // Calculate due date
    const dueDate = this.calculateDueDate(
      term,
      billDate || postingDate
    );

    // Calculate discount date if discount is applicable
    let discountDate: string | undefined;
    if (term.discount && term.discountValidityBasedOn) {
      discountDate = this.calculateDiscountDate(
        term,
        billDate || postingDate
      );
    }

    return {
      paymentTerm: term.paymentTermName,
      description: term.description || undefined,
      invoicePortion,
      paymentAmount: Math.round(paymentAmount * 100) / 100,
      basePaymentAmount: Math.round(basePaymentAmount * 100) / 100,
      dueDate,
      discountDate,
      discountType: term.discountType || undefined,
      discount: term.discount ? parseFloat(term.discount) : undefined,
      outstanding: Math.round(paymentAmount * 100) / 100,
      baseOutstanding: Math.round(basePaymentAmount * 100) / 100,
    };
  }

  /**
   * Replicate Frappe's get_payment_terms()
   * Generates payment schedule from payment terms template
   */
  getPaymentSchedule(
    terms: PaymentTermResponse[],
    postingDate: string,
    grandTotal: number,
    baseGrandTotal: number,
    billDate?: string
  ): PaymentScheduleItem[] {
    const schedule: PaymentScheduleItem[] = [];

    for (const term of terms) {
      const termDetails = this.calculatePaymentTermDetails(
        term,
        postingDate,
        grandTotal,
        baseGrandTotal,
        billDate
      );
      schedule.push(termDetails);
    }

    return schedule;
  }

  /**
   * Replicate Frappe's get_due_date()
   * Calculates due date based on payment term settings
   */
  calculateDueDate(
    term: PaymentTermResponse,
    baseDate: string
  ): string {
    const base = new Date(baseDate);
    let dueDate = new Date(base);

    if (term.dueDateBasedOn === 'Day(s) after invoice date') {
      if (term.creditDays) {
        dueDate.setDate(dueDate.getDate() + term.creditDays);
      }
    } else if (term.dueDateBasedOn === 'Day(s) after the end of the invoice month') {
      // Set to last day of month, then add credit days
      dueDate = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      if (term.creditDays) {
        dueDate.setDate(dueDate.getDate() + term.creditDays);
      }
    } else if (term.dueDateBasedOn === 'Month(s) after the end of the invoice month') {
      // Set to last day of month, then add credit months
      dueDate = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      if (term.creditMonths) {
        dueDate.setMonth(dueDate.getMonth() + term.creditMonths);
      }
    }

    // Ensure due date is not before posting date
    if (dueDate < base) {
      dueDate = new Date(base);
    }

    return dueDate.toISOString().split('T')[0];
  }

  /**
   * Replicate Frappe's get_discount_date()
   * Calculates discount validity date
   */
  calculateDiscountDate(
    term: PaymentTermResponse,
    baseDate: string
  ): string {
    if (!term.discountValidityBasedOn || !term.discountValidity) {
      return baseDate;
    }

    const base = new Date(baseDate);
    let discountDate = new Date(base);

    if (term.discountValidityBasedOn === 'Day(s) after invoice date') {
      discountDate.setDate(discountDate.getDate() + term.discountValidity);
    } else if (term.discountValidityBasedOn === 'Day(s) after the end of the invoice month') {
      discountDate = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      discountDate.setDate(discountDate.getDate() + term.discountValidity);
    } else if (term.discountValidityBasedOn === 'Month(s) after the end of the invoice month') {
      discountDate = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      discountDate.setMonth(discountDate.getMonth() + term.discountValidity);
    }

    return discountDate.toISOString().split('T')[0];
  }
}

export const paymentTermBusinessLogic = new PaymentTermBusinessLogic();

