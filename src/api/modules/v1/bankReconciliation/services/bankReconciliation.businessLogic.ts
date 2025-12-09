/**
 * Bank Reconciliation Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { roundTo } from '../../../../../shared/utils/helpers';

export interface BankReconciliationEntry {
  voucherType: string;
  voucherNo: string;
  postingDate: string;
  debit: number;
  credit: number;
  amount: number;
  clearanceDate?: string;
  isReconciled: boolean;
}

export class BankReconciliationBusinessLogic {
  /**
   * Replicate Frappe's get_entries()
   * Gets GL entries for bank reconciliation
   * Note: Actual implementation would fetch from GL Entry repository
   */
  getEntries(
    _accountId: string,
    _companyId: string,
    _fromDate: string,
    _toDate: string
  ): BankReconciliationEntry[] {
    // This would be implemented by calling the repository method
    // getGLEntriesForReconciliation()
    return [];
  }

  /**
   * Replicate Frappe's reconcile_entries()
   * Reconciles bank entries by setting clearance date
   */
  reconcileEntries(
    entries: BankReconciliationEntry[],
    clearanceDate: string
  ): BankReconciliationEntry[] {
    return entries.map(entry => ({
      ...entry,
      clearanceDate,
      isReconciled: true,
    }));
  }

  /**
   * Replicate Frappe's unreconcile_entries()
   * Unreconciles bank entries by clearing clearance date
   */
  unreconcileEntries(
    entries: BankReconciliationEntry[]
  ): BankReconciliationEntry[] {
    return entries.map(entry => ({
      ...entry,
      clearanceDate: undefined,
      isReconciled: false,
    }));
  }

  /**
   * Calculate closing balance from entries
   */
  calculateClosingBalance(
    openingBalance: number,
    entries: BankReconciliationEntry[]
  ): number {
    let balance = openingBalance;

    for (const entry of entries) {
      if (entry.debit) {
        balance += entry.debit;
      }
      if (entry.credit) {
        balance -= entry.credit;
      }
    }

    return roundTo(balance, 2);
  }
}

export const bankReconciliationBusinessLogic = new BankReconciliationBusinessLogic();

