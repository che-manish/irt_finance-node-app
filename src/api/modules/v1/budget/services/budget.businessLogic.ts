/**
 * Budget Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { roundTo } from '../../../../../shared/utils/helpers';

export class BudgetBusinessLogic {
  /**
   * Replicate Frappe's validate_budget_against_actuals()
   * Validates budget against actuals
   */
  validateBudgetAgainstActuals(
    budgetAmount: number,
    actualAmount: number
  ): {
    variance: number;
    variancePercentage: number;
    isOverBudget: boolean;
  } {
    const variance = actualAmount - budgetAmount;
    const variancePercentage = budgetAmount > 0 ? (variance / budgetAmount) * 100 : 0;
    const isOverBudget = variance > 0;

    return {
      variance: roundTo(variance, 2),
      variancePercentage: roundTo(variancePercentage, 2),
      isOverBudget,
    };
  }

  /**
   * Replicate Frappe's get_budget_variance()
   * Calculates budget variance
   */
  getBudgetVariance(
    budgetAmount: number,
    actualAmount: number
  ): number {
    return roundTo(actualAmount - budgetAmount, 2);
  }
}

export const budgetBusinessLogic = new BudgetBusinessLogic();

