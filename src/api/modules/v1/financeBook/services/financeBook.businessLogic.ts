/**
 * Finance Book Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

export class FinanceBookBusinessLogic {
  /**
   * Replicate Frappe's validate_finance_book_dates()
   * Validates finance book dates (if applicable)
   */
  validateFinanceBookDates(
    startDate?: string,
    endDate?: string
  ): boolean {
    if (!startDate || !endDate) {
      return true; // Finance books may not have dates
    }

    return new Date(startDate) <= new Date(endDate);
  }
}

export const financeBookBusinessLogic = new FinanceBookBusinessLogic();

