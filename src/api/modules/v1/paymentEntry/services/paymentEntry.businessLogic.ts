/**
 * Payment Entry Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 * These functions handle calculations, transformations, and data processing
 */

import { CreatePaymentEntryDto, UpdatePaymentEntryDto, CreatePaymentEntryReferenceDto } from '../types/paymentEntry.types';
import { roundTo } from '../../../../../shared/utils/helpers';

export class PaymentEntryBusinessLogic {
  /**
   * Replicate Frappe's setup_party_account_field()
   * Sets party_account_field based on payment type
   */
  setupPartyAccountField(data: CreatePaymentEntryDto | UpdatePaymentEntryDto): {
    partyAccountField: string;
    partyAccount?: string;
    partyAccountCurrency?: string;
  } {
    if (data.paymentType === 'Receive') {
      return {
        partyAccountField: 'paid_from',
        partyAccount: data.paidFrom,
        partyAccountCurrency: data.paidFromAccountCurrency,
      };
    } else if (data.paymentType === 'Pay') {
      return {
        partyAccountField: 'paid_to',
        partyAccount: data.paidTo,
        partyAccountCurrency: data.paidToAccountCurrency,
      };
    } else {
      // Internal Transfer
      return {
        partyAccountField: 'paid_from',
        partyAccount: data.paidFrom,
        partyAccountCurrency: data.paidFromAccountCurrency,
      };
    }
  }

  /**
   * Replicate Frappe's set_received_amount()
   * Sets received amount based on paid amount and currencies
   */
  setReceivedAmount(
    data: CreatePaymentEntryDto | UpdatePaymentEntryDto
  ): number | undefined {
    if (data.paymentType === 'Internal Transfer') {
      return data.paidAmount;
    }

    if (
      data.paidFromAccountCurrency === data.paidToAccountCurrency &&
      data.paidAmount !== undefined
    ) {
      return data.paidAmount;
    }

    return data.receivedAmount;
  }

  /**
   * Replicate Frappe's set_amounts_in_company_currency()
   * Calculates base amounts in company currency
   */
  setAmountsInCompanyCurrency(
    data: CreatePaymentEntryDto | UpdatePaymentEntryDto
  ): {
    basePaidAmount: number;
    baseReceivedAmount: number;
  } {
    const sourceExchangeRate = data.sourceExchangeRate || 1;
    const targetExchangeRate = data.targetExchangeRate || 1;

    const basePaidAmount = roundTo(
      (data.paidAmount || 0) * sourceExchangeRate,
      2
    );
    const baseReceivedAmount = roundTo(
      (data.receivedAmount || 0) * targetExchangeRate,
      2
    );

    return {
      basePaidAmount,
      baseReceivedAmount,
    };
  }

  /**
   * Replicate Frappe's set_total_allocated_amount()
   * Calculates total allocated amount from references
   */
  setTotalAllocatedAmount(
    references: CreatePaymentEntryReferenceDto[] | undefined,
    sourceExchangeRate: number,
    targetExchangeRate: number,
    paymentType: string
  ): {
    totalAllocatedAmount: number;
    baseTotalAllocatedAmount: number;
  } {
    if (paymentType === 'Internal Transfer' || !references) {
      return {
        totalAllocatedAmount: 0,
        baseTotalAllocatedAmount: 0,
      };
    }

    let totalAllocatedAmount = 0;
    let baseTotalAllocatedAmount = 0;

    for (const ref of references) {
      if (ref.allocatedAmount) {
        totalAllocatedAmount += ref.allocatedAmount;
        // Use appropriate exchange rate based on payment type
        const exchangeRate = paymentType === 'Receive' ? sourceExchangeRate : targetExchangeRate;
        baseTotalAllocatedAmount += roundTo(ref.allocatedAmount * exchangeRate, 2);
      }
    }

    return {
      totalAllocatedAmount: Math.abs(totalAllocatedAmount),
      baseTotalAllocatedAmount: Math.abs(baseTotalAllocatedAmount),
    };
  }

  /**
   * Replicate Frappe's set_unallocated_amount()
   * Calculates unallocated amount
   */
  setUnallocatedAmount(
    data: CreatePaymentEntryDto | UpdatePaymentEntryDto,
    baseTotalAllocatedAmount: number,
    basePaidAmount: number,
    baseReceivedAmount: number,
    deductionsAmount: number = 0,
    includedTaxes: number = 0
  ): number {
    if (!data.party) {
      return 0;
    }

    if (data.paymentType === 'Receive') {
      if (baseTotalAllocatedAmount < basePaidAmount + deductionsAmount) {
        return roundTo(
          (basePaidAmount + deductionsAmount - baseTotalAllocatedAmount - includedTaxes) /
            (data.sourceExchangeRate || 1),
          2
        );
      }
    } else if (data.paymentType === 'Pay') {
      if (baseTotalAllocatedAmount < baseReceivedAmount - deductionsAmount) {
        return roundTo(
          (baseReceivedAmount - deductionsAmount - baseTotalAllocatedAmount - includedTaxes) /
            (data.targetExchangeRate || 1),
          2
        );
      }
    }

    return 0;
  }

  /**
   * Replicate Frappe's set_exchange_gain_loss()
   * Calculates exchange gain/loss
   */
  setExchangeGainLoss(
    basePaidAmount: number,
    baseReceivedAmount: number
  ): number {
    return roundTo(basePaidAmount - baseReceivedAmount, 2);
  }

  /**
   * Replicate Frappe's set_difference_amount()
   * Calculates difference amount
   */
  setDifferenceAmount(
    data: CreatePaymentEntryDto | UpdatePaymentEntryDto,
    baseTotalAllocatedAmount: number,
    baseUnallocatedAmount: number,
    basePaidAmount: number,
    baseReceivedAmount: number,
    totalDeductions: number = 0,
    includedTaxes: number = 0
  ): number {
    const basePartyAmount = baseTotalAllocatedAmount + baseUnallocatedAmount;

    let differenceAmount = 0;

    if (data.paymentType === 'Receive') {
      differenceAmount = basePartyAmount - baseReceivedAmount + includedTaxes;
    } else if (data.paymentType === 'Pay') {
      differenceAmount = basePaidAmount - basePartyAmount - includedTaxes;
    } else {
      // Internal Transfer
      differenceAmount = basePaidAmount - baseReceivedAmount - includedTaxes;
    }

    return roundTo(differenceAmount - totalDeductions, 2);
  }

  /**
   * Replicate Frappe's set_title()
   * Generates title based on payment type
   */
  setTitle(data: CreatePaymentEntryDto | UpdatePaymentEntryDto): string {
    if (data.paymentType === 'Receive' || data.paymentType === 'Pay') {
      return data.party || data.partyName || '';
    } else {
      // Internal Transfer
      return `${data.paidFrom || ''} - ${data.paidTo || ''}`;
    }
  }

  /**
   * Replicate Frappe's set_remarks()
   * Creates remarks string
   */
  setRemarks(
    data: CreatePaymentEntryDto | UpdatePaymentEntryDto,
    companyCurrency: string
  ): string {
    const remarks: string[] = [];

    if (data.paymentType === 'Internal Transfer') {
      remarks.push(
        `Amount ${data.paidFromAccountCurrency || companyCurrency} ${data.paidAmount || 0} transferred from ${data.paidFrom || ''} to ${data.paidTo || ''}`
      );
    } else {
      const currency = data.paymentType === 'Receive'
        ? (data.paidToAccountCurrency || companyCurrency)
        : (data.paidFromAccountCurrency || companyCurrency);
      const amount = data.paymentType === 'Receive'
        ? (data.paidAmount || 0)
        : (data.receivedAmount || 0);
      const action = data.paymentType === 'Receive' ? 'received from' : 'paid to';

      remarks.push(`Amount ${currency} ${amount} ${action} ${data.party || ''}`);
    }

    if (data.referenceNo && data.referenceDate) {
      const refDate = new Date(data.referenceDate).toLocaleDateString();
      remarks.push(`Transaction reference no ${data.referenceNo} dated ${refDate}`);
    }

    if (data.references && (data.paymentType === 'Receive' || data.paymentType === 'Pay')) {
      const partyCurrency = data.paidFromAccountCurrency || data.paidToAccountCurrency || companyCurrency;
      for (const ref of data.references) {
        if (ref.allocatedAmount) {
          remarks.push(
            `Amount ${partyCurrency} ${ref.allocatedAmount} against ${ref.referenceDoctype} ${ref.referenceName}`
          );
        }
      }
    }

    return remarks.join('\n');
  }

  /**
   * Replicate Frappe's set_status()
   * Sets status based on payment entry state
   */
  setStatus(
    _data: CreatePaymentEntryDto | UpdatePaymentEntryDto,
    isSubmitted: boolean = false
  ): string {
    if (isSubmitted) {
      return 'Submitted';
    }
    return 'Draft';
  }

  /**
   * Replicate Frappe's set_amounts()
   * Main function that calls all amount-setting functions
   */
  setAmounts(
    data: CreatePaymentEntryDto | UpdatePaymentEntryDto,
    references: CreatePaymentEntryReferenceDto[] | undefined,
    deductionsAmount: number = 0,
    includedTaxes: number = 0
  ): {
    receivedAmount: number | undefined;
    basePaidAmount: number;
    baseReceivedAmount: number;
    totalAllocatedAmount: number;
    baseTotalAllocatedAmount: number;
    unallocatedAmount: number;
    exchangeGainLoss: number;
    differenceAmount: number;
  } {
    // 1. Set received amount
    const receivedAmount = this.setReceivedAmount(data);

    // 2. Set amounts in company currency
    const { basePaidAmount, baseReceivedAmount } = this.setAmountsInCompanyCurrency(data);

    // 3. Set total allocated amount
    const { totalAllocatedAmount, baseTotalAllocatedAmount } = this.setTotalAllocatedAmount(
      references,
      data.sourceExchangeRate || 1,
      data.targetExchangeRate || 1,
      data.paymentType || 'Pay'
    );

    // 4. Set unallocated amount
    const unallocatedAmount = this.setUnallocatedAmount(
      data,
      baseTotalAllocatedAmount,
      basePaidAmount,
      baseReceivedAmount,
      deductionsAmount,
      includedTaxes
    );

    // 5. Set exchange gain/loss
    const exchangeGainLoss = this.setExchangeGainLoss(basePaidAmount, baseReceivedAmount);

    // 6. Set difference amount
    const differenceAmount = this.setDifferenceAmount(
      data,
      baseTotalAllocatedAmount,
      unallocatedAmount * (data.paymentType === 'Receive' ? (data.sourceExchangeRate || 1) : (data.targetExchangeRate || 1)),
      basePaidAmount,
      baseReceivedAmount,
      deductionsAmount,
      includedTaxes
    );

    return {
      receivedAmount,
      basePaidAmount,
      baseReceivedAmount,
      totalAllocatedAmount,
      baseTotalAllocatedAmount,
      unallocatedAmount,
      exchangeGainLoss,
      differenceAmount,
    };
  }
}

export const paymentEntryBusinessLogic = new PaymentEntryBusinessLogic();

