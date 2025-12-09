import { CreateTaxCategoryDto, UpdateTaxCategoryDto } from '../types/taxCategory.types';
import { ConflictError } from '../../../../../shared/utils/errors';
import { taxCategoryRepository } from '../repositories/taxCategory.repository';

export class TaxCategoryValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Frappe Tax Category has no custom validation, only unique title check
   */
  async validateTaxCategory(
    _data: CreateTaxCategoryDto | UpdateTaxCategoryDto,
    _taxCategoryId?: string
  ): Promise<void> {
    // Frappe Tax Category has no custom validation methods
    // Only unique title validation is handled at database level and in service
  }

  /**
   * Validate unique tax category title
   */
  async validateUniqueTitle(title: string, excludeId?: string): Promise<void> {
    const existing = await taxCategoryRepository.findByTitle(title, excludeId);
    if (existing) {
      throw new ConflictError(`Tax Category with title "${title}" already exists`);
    }
  }
}

export const taxCategoryValidation = new TaxCategoryValidation();

