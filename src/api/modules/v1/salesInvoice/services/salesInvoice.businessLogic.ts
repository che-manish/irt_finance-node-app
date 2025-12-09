/**
 * Sales Invoice Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 * These functions handle calculations, transformations, and data processing
 */

import { CreateSalesInvoiceDto, UpdateSalesInvoiceDto, CreateSalesInvoiceItemDto } from '../types/salesInvoice.types';
import { roundTo } from '../../../../../shared/utils/helpers';

export class SalesInvoiceBusinessLogic {
  /**
   * Replicate Frappe's set_missing_values()
   * Sets missing values like debit_to, due_date, party_account_currency
   */
  setMissingValues(
    data: CreateSalesInvoiceDto | UpdateSalesInvoiceDto,
    debitTo?: string,
    dueDate?: string,
    partyAccountCurrency?: string
  ): {
    debitTo?: string;
    dueDate?: string;
    partyAccountCurrency?: string;
  } {
    const result: {
      debitTo?: string;
      dueDate?: string;
      partyAccountCurrency?: string;
    } = {};

    // Set debit_to if not provided (would need to fetch from party account)
    if (!data.debitTo && debitTo) {
      result.debitTo = debitTo;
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
   * Calculates taxes and totals for sales invoice
   * This is a simplified version - full implementation would need tax template processing
   */
  calculateTaxesAndTotals(
    items: CreateSalesInvoiceItemDto[],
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
   * Replicate Frappe's set_against_income_account()
   * Sets against account for debit to account
   */
  setAgainstIncomeAccount(items: CreateSalesInvoiceItemDto[]): string {
    const incomeAccounts = new Set<string>();

    for (const item of items) {
      if (item.incomeAccount) {
        incomeAccounts.add(item.incomeAccount);
      }
    }

    return Array.from(incomeAccounts).join(', ');
  }

  /**
   * Replicate Frappe's set_income_account_for_fixed_assets()
   * Sets income account for fixed assets (would need asset module integration)
   */
  setIncomeAccountForFixedAssets(
    items: CreateSalesInvoiceItemDto[],
    _companyId: string
  ): CreateSalesInvoiceItemDto[] {
    // This would require asset module integration
    // For now, return items as-is
    // Note: isFixedAsset and asset properties would come from item master integration
    return items;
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
   * Replicate Frappe's add_remarks()
   * Creates remarks from PO number and date
   */
  addRemarks(
    data: CreateSalesInvoiceDto | UpdateSalesInvoiceDto
  ): string {
    if (data.remarks) {
      return data.remarks;
    }

    // Note: poNo and poDate would come from Sales Order reference
    // For now, return empty string if no remarks provided
    return '';
  }
}

export const salesInvoiceBusinessLogic = new SalesInvoiceBusinessLogic();

