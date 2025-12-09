/**
 * Payment Reconciliation Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { roundTo } from '../../../../../shared/utils/helpers';

export interface InvoiceEntry {
  invoiceType: string;
  invoiceNumber: string;
  amount: number;
  outstandingAmount: number;
  currency: string;
  exchangeRate: number;
}

export interface PaymentEntry {
  referenceType: string;
  referenceName: string;
  amount: number;
  outstandingAmount: number;
  currency: string;
  exchangeRate: number;
}

export interface AllocationEntry {
  referenceType: string;
  referenceName: string;
  invoiceType: string;
  invoiceNumber: string;
  allocatedAmount: number;
  differenceAmount: number;
}

export class PaymentReconciliationBusinessLogic {
  /**
   * Replicate Frappe's match_payments_with_invoices()
   * Matches payments with invoices based on FIFO ordering
   */
  matchPaymentsWithInvoices(
    invoices: InvoiceEntry[],
    payments: PaymentEntry[]
  ): AllocationEntry[] {
    const allocations: AllocationEntry[] = [];
    const sortedInvoices = [...invoices].sort((a, b) => 
      new Date(a.invoiceNumber).getTime() - new Date(b.invoiceNumber).getTime()
    );
    const sortedPayments = [...payments].sort((a, b) => 
      new Date(a.referenceName).getTime() - new Date(b.referenceName).getTime()
    );

    for (const payment of sortedPayments) {
      let remainingPaymentAmount = payment.outstandingAmount;

      for (const invoice of sortedInvoices) {
        if (remainingPaymentAmount <= 0) break;
        if (invoice.outstandingAmount <= 0) continue;

        const allocatedAmount = Math.min(remainingPaymentAmount, invoice.outstandingAmount);
        const differenceAmount = 0; // Would be calculated based on exchange rates

        allocations.push({
          referenceType: payment.referenceType,
          referenceName: payment.referenceName,
          invoiceType: invoice.invoiceType,
          invoiceNumber: invoice.invoiceNumber,
          allocatedAmount: roundTo(allocatedAmount, 2),
          differenceAmount: roundTo(differenceAmount, 2),
        });

        remainingPaymentAmount -= allocatedAmount;
        invoice.outstandingAmount -= allocatedAmount;
      }
    }

    return allocations;
  }

  /**
   * Replicate Frappe's allocate_payments()
   * Allocates payments to invoices using FIFO method
   */
  allocatePayments(
    invoices: InvoiceEntry[],
    payments: PaymentEntry[]
  ): AllocationEntry[] {
    return this.matchPaymentsWithInvoices(invoices, payments);
  }
}

export const paymentReconciliationBusinessLogic = new PaymentReconciliationBusinessLogic();

