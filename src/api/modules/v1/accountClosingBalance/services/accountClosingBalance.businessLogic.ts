/**
 * Account Closing Balance Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { roundTo } from '../../../../../shared/utils/helpers';

export class AccountClosingBalanceBusinessLogic {
  /**
   * Replicate Frappe's calculate_closing_balance()
   * Calculates closing balance for an account
   */
  calculateClosingBalance(
    openingBalance: number,
    totalDebit: number,
    totalCredit: number
  ): number {
    return roundTo(openingBalance + totalDebit - totalCredit, 2);
  }

  /**
   * Replicate Frappe's validate_closing_date()
   * Validates closing date is at period end
   */
  validateClosingDate(
    closingDate: string,
    fiscalYearEndDate: string
  ): boolean {
    return new Date(closingDate) <= new Date(fiscalYearEndDate);
  }
}

export const accountClosingBalanceBusinessLogic = new AccountClosingBalanceBusinessLogic();

