/**
 * Account Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { roundTo } from '../../../../../shared/utils/helpers';

export class AccountBusinessLogic {
  /**
   * Replicate Frappe's update_account_balance()
   * Updates account balance (would need GL entry calculation)
   */
  updateAccountBalance(
    currentBalance: number,
    debit: number,
    credit: number
  ): number {
    return roundTo(currentBalance + debit - credit, 2);
  }

  /**
   * Replicate Frappe's validate_account_type()
   * Validates account type
   */
  validateAccountType(
    accountType: string,
    rootType: string
  ): boolean {
    const validTypes: Record<string, string[]> = {
      'Asset': ['Asset', 'Bank', 'Cash', 'Stock'],
      'Liability': ['Liability', 'Payable'],
      'Income': ['Income'],
      'Expense': ['Expense', 'Cost of Goods Sold'],
      'Equity': ['Equity'],
    };

    const allowedTypes = validTypes[rootType] || [];
    return allowedTypes.includes(accountType);
  }
}

export const accountBusinessLogic = new AccountBusinessLogic();

