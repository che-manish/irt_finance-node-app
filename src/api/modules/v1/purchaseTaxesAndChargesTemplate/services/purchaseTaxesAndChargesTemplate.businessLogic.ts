/**
 * Purchase Taxes and Charges Template Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { PurchaseTaxesAndChargesTemplateResponse } from '../types/purchaseTaxesAndChargesTemplate.types';
import { roundTo } from '../../../../../shared/utils/helpers';

export interface TaxCalculationResult {
  taxAmount: number;
  baseTaxAmount: number;
  netAmount: number;
  baseNetAmount: number;
  total: number;
  baseTotal: number;
}

export class PurchaseTaxesAndChargesTemplateBusinessLogic {
  /**
   * Replicate Frappe's calculate_taxes()
   * Calculates tax amounts based on template and net total
   */
  calculateTaxes(
    template: PurchaseTaxesAndChargesTemplateResponse,
    netTotal: number,
    baseNetTotal: number,
    conversionRate: number = 1
  ): TaxCalculationResult[] {
    const results: TaxCalculationResult[] = [];
    let runningTotal = netTotal;
    let baseRunningTotal = baseNetTotal;

    for (const tax of template.taxes || []) {
      const rate = parseFloat(tax.rate || '0');
      let taxAmount = 0;
      let baseTaxAmount = 0;

      // Calculate tax based on charge type
      if (tax.chargeType === 'On Net Total') {
        taxAmount = (netTotal * rate) / 100;
        baseTaxAmount = (baseNetTotal * rate) / 100;
      } else if (tax.chargeType === 'On Previous Row Amount') {
        // Tax on previous row's tax amount
        if (results.length > 0 && tax.rowId) {
          const prevRowIndex = parseInt(tax.rowId) - 1;
          if (results[prevRowIndex]) {
            const prevTaxAmount = results[prevRowIndex].taxAmount;
            taxAmount = (prevTaxAmount * rate) / 100;
            baseTaxAmount = (results[prevRowIndex].baseTaxAmount * rate) / 100;
          }
        }
      } else if (tax.chargeType === 'On Previous Row Total') {
        // Tax on previous row's total
        if (results.length > 0 && tax.rowId) {
          const prevRowIndex = parseInt(tax.rowId) - 1;
          if (results[prevRowIndex]) {
            const prevTotal = results[prevRowIndex].total;
            taxAmount = (prevTotal * rate) / 100;
            baseTaxAmount = (results[prevRowIndex].baseTotal * rate) / 100;
          }
        }
      } else if (tax.chargeType === 'Actual') {
        // Actual amount (would be provided)
        taxAmount = parseFloat(tax.taxAmount || '0');
        baseTaxAmount = taxAmount * conversionRate;
      }

      taxAmount = roundTo(taxAmount, 2);
      baseTaxAmount = roundTo(baseTaxAmount, 2);

      const netAmount = runningTotal;
      const baseNetAmount = baseRunningTotal;
      const total = runningTotal + taxAmount;
      const baseTotal = baseRunningTotal + baseTaxAmount;

      results.push({
        taxAmount,
        baseTaxAmount,
        netAmount: roundTo(netAmount, 2),
        baseNetAmount: roundTo(baseNetAmount, 2),
        total: roundTo(total, 2),
        baseTotal: roundTo(baseTotal, 2),
      });

      runningTotal = total;
      baseRunningTotal = baseTotal;
    }

    return results;
  }

  /**
   * Replicate Frappe's apply_tax_template()
   * Applies tax template to a transaction
   */
  applyTaxTemplate(
    template: PurchaseTaxesAndChargesTemplateResponse,
    netTotal: number,
    baseNetTotal: number,
    conversionRate: number = 1
  ): {
    totalTaxesAndCharges: number;
    baseTotalTaxesAndCharges: number;
    grandTotal: number;
    baseGrandTotal: number;
    taxDetails: TaxCalculationResult[];
  } {
    const taxDetails = this.calculateTaxes(template, netTotal, baseNetTotal, conversionRate);

    const totalTaxesAndCharges = taxDetails.reduce((sum, tax) => sum + tax.taxAmount, 0);
    const baseTotalTaxesAndCharges = taxDetails.reduce((sum, tax) => sum + tax.baseTaxAmount, 0);

    const grandTotal = netTotal + totalTaxesAndCharges;
    const baseGrandTotal = baseNetTotal + baseTotalTaxesAndCharges;

    return {
      totalTaxesAndCharges: roundTo(totalTaxesAndCharges, 2),
      baseTotalTaxesAndCharges: roundTo(baseTotalTaxesAndCharges, 2),
      grandTotal: roundTo(grandTotal, 2),
      baseGrandTotal: roundTo(baseGrandTotal, 2),
      taxDetails,
    };
  }
}

export const purchaseTaxesAndChargesTemplateBusinessLogic = new PurchaseTaxesAndChargesTemplateBusinessLogic();

