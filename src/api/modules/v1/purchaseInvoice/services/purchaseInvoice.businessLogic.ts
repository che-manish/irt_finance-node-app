/**
 * Purchase Invoice Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 * These functions handle calculations, transformations, and data processing
 */

import { CreatePurchaseInvoiceDto, UpdatePurchaseInvoiceDto, CreatePurchaseInvoiceItemDto } from '../types/purchaseInvoice.types';
import { roundTo } from '../../../../../shared/utils/helpers';

export class PurchaseInvoiceBusinessLogic {
  /**
   * Replicate Frappe's set_missing_values()
   * Sets missing values like credit_to, due_date, party_account_currency
   */
  setMissingValues(
    data: CreatePurchaseInvoiceDto | UpdatePurchaseInvoiceDto,
    creditTo?: string,
    dueDate?: string,
    partyAccountCurrency?: string
  ): {
    creditTo?: string;
    dueDate?: string;
    partyAccountCurrency?: string;
  } {
    const result: {
      creditTo?: string;
      dueDate?: string;
      partyAccountCurrency?: string;
    } = {};

    // Set credit_to if not provided (would need to fetch from party account)
    if (!data.creditTo && creditTo) {
      result.creditTo = creditTo;
    }

    // Set due_date if not provided (would need to calculate from payment terms)
    if (!data.dueDate && dueDate) {
      result.dueDate = dueDate;
    }

    // Set party_account_currency
    if (partyAccountCurrency) {
      result.partyAccountCurrency = partyAccountCurrency;
    }

    return result;
  }

  /**
   * Replicate Frappe's calculate_taxes_and_totals()
   * Calculates taxes and totals for purchase invoice
   * This is a simplified version - full implementation would need tax template processing
   */
  calculateTaxesAndTotals(
    items: CreatePurchaseInvoiceItemDto[],
    taxes: any[] = [],
    discountAmount: number = 0,
    conversionRate: number = 1
  ): {
    netTotal: number;
    baseNetTotal: number;
    totalTaxesAndCharges: number;
    baseTotalTaxesAndCharges: number;
    grandTotal: number;
    baseGrandTotal: number;
    roundingAdjustment: number;
    roundedTotal: number;
  } {
    // Calculate net total from items
    let netTotal = 0;
    let baseNetTotal = 0;

    for (const item of items) {
      const amount = item.qty * item.rate;
      const itemDiscountAmount = item.discountAmount || (item.discountPercentage ? (amount * item.discountPercentage / 100) : 0);
      const netAmount = amount - itemDiscountAmount;
      netTotal += netAmount;
      baseNetTotal += netAmount * conversionRate;
    }

    // Apply document-level discount
    const netTotalAfterDiscount = netTotal - discountAmount;
    const baseNetTotalAfterDiscount = baseNetTotal - (discountAmount * conversionRate);

    // Calculate taxes (simplified - would need full tax template processing)
    let totalTaxesAndCharges = 0;
    for (const tax of taxes) {
      totalTaxesAndCharges += tax.taxAmount || 0;
    }
    const baseTotalTaxesAndCharges = totalTaxesAndCharges * conversionRate;

    // Calculate grand total
    const grandTotal = netTotalAfterDiscount + totalTaxesAndCharges;
    const baseGrandTotal = baseNetTotalAfterDiscount + baseTotalTaxesAndCharges;

    // Rounding adjustment (would be calculated based on rounding settings)
    const roundingAdjustment = 0;
    const roundedTotal = grandTotal + roundingAdjustment;

    return {
      netTotal: roundTo(netTotal, 2),
      baseNetTotal: roundTo(baseNetTotal, 2),
      totalTaxesAndCharges: roundTo(totalTaxesAndCharges, 2),
      baseTotalTaxesAndCharges: roundTo(baseTotalTaxesAndCharges, 2),
      grandTotal: roundTo(grandTotal, 2),
      baseGrandTotal: roundTo(baseGrandTotal, 2),
      roundingAdjustment: roundTo(roundingAdjustment, 2),
      roundedTotal: roundTo(roundedTotal, 2),
    };
  }

  /**
   * Replicate Frappe's set_paid_amount()
   * Calculates paid amount from payments
   */
  setPaidAmount(
    payments: Array<{ amount: number }> = [],
    conversionRate: number = 1
  ): {
    paidAmount: number;
    basePaidAmount: number;
  } {
    let paidAmount = 0;
    let basePaidAmount = 0;

    for (const payment of payments) {
      const amount = payment.amount || 0;
      paidAmount += amount;
      basePaidAmount += roundTo(amount * conversionRate, 2);
    }

    return {
      paidAmount: roundTo(paidAmount, 2),
      basePaidAmount: roundTo(basePaidAmount, 2),
    };
  }

  /**
   * Replicate Frappe's set_against_expense_account()
   * Sets against account for credit to account
   */
  setAgainstExpenseAccount(items: CreatePurchaseInvoiceItemDto[]): string {
    const expenseAccounts = new Set<string>();

    for (const item of items) {
      if (item.expenseAccount) {
        expenseAccounts.add(item.expenseAccount);
      }
    }

    return Array.from(expenseAccounts).join(', ');
  }

  /**
   * Replicate Frappe's set_expense_account()
   * Sets expense account for items (would need item master integration)
   */
  setExpenseAccount(
    items: CreatePurchaseInvoiceItemDto[],
    _companyId: string
  ): CreatePurchaseInvoiceItemDto[] {
    // This would require item master integration
    // For now, return items as-is
    return items.map(item => {
      if (!item.expenseAccount) {
        // Would fetch expense account from item or company settings
        // item.expenseAccount = getItemExpenseAccount(item.itemCode, companyId);
      }
      return item;
    });
  }

  /**
   * Replicate Frappe's set_status()
   * Sets invoice status based on amounts and payments
   */
  setStatus(
    grandTotal: number,
    outstandingAmount: number,
    paidAmount: number,
    isReturn: boolean = false,
    isCancelled: boolean = false
  ): string {
    if (isCancelled) {
      return 'Cancelled';
    }

    if (isReturn) {
      return 'Return';
    }

    if (outstandingAmount <= 0) {
      return 'Paid';
    }

    if (paidAmount > 0 && paidAmount < grandTotal) {
      return 'Partly Paid';
    }

    if (outstandingAmount > 0) {
      return 'Unpaid';
    }

    return 'Draft';
  }

  /**
   * Replicate Frappe's calculate_outstanding_amount()
   * Calculates outstanding amount
   */
  calculateOutstandingAmount(
    grandTotal: number,
    paidAmount: number,
    writeOffAmount: number = 0
  ): number {
    return roundTo(grandTotal - paidAmount - writeOffAmount, 2);
  }

  /**
   * Replicate Frappe's create_remarks()
   * Creates remarks from bill number and date
   */
  createRemarks(
    data: CreatePurchaseInvoiceDto | UpdatePurchaseInvoiceDto
  ): string {
    if (data.remarks) {
      return data.remarks;
    }

    if (data.billNo) {
      let remarks = `Against Supplier Bill ${data.billNo}`;
      if (data.billDate) {
        const billDate = new Date(data.billDate).toLocaleDateString();
        remarks += ` dated ${billDate}`;
      }
      return remarks;
    }

    return 'No Remarks';
  }
}

export const purchaseInvoiceBusinessLogic = new PurchaseInvoiceBusinessLogic();

