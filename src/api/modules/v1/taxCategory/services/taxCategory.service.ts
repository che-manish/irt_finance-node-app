import { taxCategoryRepository } from '../repositories/taxCategory.repository';
import { CreateTaxCategoryDto, UpdateTaxCategoryDto, TaxCategoryResponse, GetTaxCategoriesQuery } from '../types/taxCategory.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { taxCategoryValidation } from './taxCategory.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';

export class TaxCategoryService {
  /**
   * Get all tax categories with filters
   */
  async getAllTaxCategories(filters?: GetTaxCategoriesQuery): Promise<{
    data: TaxCategoryResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await taxCategoryRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get tax category by ID
   */
  async getTaxCategoryById(id: string): Promise<TaxCategoryResponse> {
    const taxCategory = await taxCategoryRepository.findById(id);
    if (!taxCategory) {
      throw new NotFoundError(`Tax Category ${id} not found`);
    }
    return taxCategory;
  }

  /**
   * Create tax category
   */
  async createTaxCategory(
    data: CreateTaxCategoryDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<TaxCategoryResponse> {
    // Validate tax category data
    await taxCategoryValidation.validateTaxCategory(data);
    await taxCategoryValidation.validateUniqueTitle(data.title);

    // Create tax category
    const taxCategory = await taxCategoryRepository.create({
      title: data.title,
      isActive: true,
      createdBy: userId,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Tax Category',
        taxCategory.id,
        `Created Tax Category: ${taxCategory.title}`,
        { ...data }
      );
    }

    return taxCategory;
  }

  /**
   * Update tax category
   */
  async updateTaxCategory(
    id: string,
    data: UpdateTaxCategoryDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<TaxCategoryResponse> {
    // Check if tax category exists
    const existing = await taxCategoryRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Tax Category ${id} not found`);
    }

    // Validate tax category data
    await taxCategoryValidation.validateTaxCategory(data, id);
    if (data.title && data.title !== existing.title) {
      await taxCategoryValidation.validateUniqueTitle(data.title, id);
    }

    // Get previous data for activity log
    const previousData = { ...existing };

    // Update tax category
    const taxCategory = await taxCategoryRepository.update(id, {
      title: data.title,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Tax Category',
        taxCategory.id,
        previousData,
        taxCategory,
        `Updated Tax Category: ${taxCategory.title}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return taxCategory;
  }

  /**
   * Delete tax category (soft delete)
   */
  async deleteTaxCategory(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; title: string }> {
    // Check if tax category exists
    const taxCategory = await taxCategoryRepository.findById(id);
    if (!taxCategory) {
      throw new NotFoundError(`Tax Category ${id} not found`);
    }

    // Soft delete tax category
    await taxCategoryRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Tax Category',
        taxCategory.id,
        `Deleted Tax Category: ${taxCategory.title}`,
        taxCategory
      );
    }

    return {
      id: taxCategory.id,
      title: taxCategory.title,
    };
  }
}

export const taxCategoryService = new TaxCategoryService();

