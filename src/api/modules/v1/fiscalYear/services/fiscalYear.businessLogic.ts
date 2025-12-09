/**
 * Fiscal Year Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

export class FiscalYearBusinessLogic {
  /**
   * Replicate Frappe's check_overlap()
   * Checks for overlapping fiscal years
   */
  checkOverlap(
    yearStartDate: string,
    yearEndDate: string,
    existingYears: Array<{ yearStartDate: string; yearEndDate: string }>
  ): boolean {
    const start = new Date(yearStartDate);
    const end = new Date(yearEndDate);

    for (const existingYear of existingYears) {
      const existingStart = new Date(existingYear.yearStartDate);
      const existingEnd = new Date(existingYear.yearEndDate);

      // Check for overlap
      if (
        (start >= existingStart && start <= existingEnd) ||
        (end >= existingStart && end <= existingEnd) ||
        (start <= existingStart && end >= existingEnd)
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * Replicate Frappe's validate_dates()
   * Validates year start and end dates
   */
  validateDates(
    yearStartDate: string,
    yearEndDate: string
  ): boolean {
    return new Date(yearStartDate) < new Date(yearEndDate);
  }
}

export const fiscalYearBusinessLogic = new FiscalYearBusinessLogic();

