import { CreateFinanceBookDto, UpdateFinanceBookDto } from '../types/financeBook.types';
import { ConflictError } from '../../../../../shared/utils/errors';
import { financeBookRepository } from '../repositories/financeBook.repository';

export class FinanceBookValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Frappe Finance Book has no custom validation, only unique name check
   */
  async validateFinanceBook(
    _data: CreateFinanceBookDto | UpdateFinanceBookDto,
    _financeBookId?: string
  ): Promise<void> {
    // Frappe Finance Book has no custom validation methods
    // Only unique name validation is handled at database level and in service
  }

  /**
   * Validate unique finance book name
   */
  async validateUniqueName(financeBookName: string, excludeId?: string): Promise<void> {
    const existing = await financeBookRepository.findByName(financeBookName, excludeId);
    if (existing) {
      throw new ConflictError(`Finance Book with name "${financeBookName}" already exists`);
    }
  }
}

export const financeBookValidation = new FinanceBookValidation();

