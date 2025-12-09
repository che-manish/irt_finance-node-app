import { financeBookRepository } from '../repositories/financeBook.repository';
import { CreateFinanceBookDto, UpdateFinanceBookDto, FinanceBookResponse, GetFinanceBooksQuery } from '../types/financeBook.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { financeBookValidation } from './financeBook.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { financeBookBusinessLogic } from './financeBook.businessLogic';

export class FinanceBookService {
  /**
   * Get all finance books with filters
   */
  async getAllFinanceBooks(filters?: GetFinanceBooksQuery): Promise<{
    data: FinanceBookResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await financeBookRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get finance book by ID
   */
  async getFinanceBookById(id: string): Promise<FinanceBookResponse> {
    const financeBook = await financeBookRepository.findById(id);
    if (!financeBook) {
      throw new NotFoundError(`Finance Book ${id} not found`);
    }
    return financeBook;
  }

  /**
   * Create finance book
   */
  async createFinanceBook(
    data: CreateFinanceBookDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<FinanceBookResponse> {
    // Validate finance book data
    await financeBookValidation.validateFinanceBook(data);
    await financeBookValidation.validateUniqueName(data.financeBookName);

    // Create finance book
    const financeBook = await financeBookRepository.create({
      financeBookName: data.financeBookName,
      isActive: true,
      createdBy: userId,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Finance Book',
        financeBook.id,
        `Created Finance Book: ${financeBook.financeBookName}`,
        { ...data }
      );
    }

    return financeBook;
  }

  /**
   * Update finance book
   */
  async updateFinanceBook(
    id: string,
    data: UpdateFinanceBookDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<FinanceBookResponse> {
    // Check if finance book exists
    const existing = await financeBookRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Finance Book ${id} not found`);
    }

    // Validate finance book data
    await financeBookValidation.validateFinanceBook(data, id);
    if (data.financeBookName && data.financeBookName !== existing.financeBookName) {
      await financeBookValidation.validateUniqueName(data.financeBookName, id);
    }

    // Get previous data for activity log
    const previousData = { ...existing };

    // Update finance book
    const financeBook = await financeBookRepository.update(id, {
      financeBookName: data.financeBookName,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Finance Book',
        financeBook.id,
        previousData,
        financeBook,
        `Updated Finance Book: ${financeBook.financeBookName}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return financeBook;
  }

  /**
   * Validate finance book dates
   * Uses business logic to validate dates
   */
  validateFinanceBookDates(
    startDate?: string,
    endDate?: string
  ): boolean {
    return financeBookBusinessLogic.validateFinanceBookDates(startDate, endDate);
  }

  /**
   * Delete finance book (soft delete)
   */
  async deleteFinanceBook(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; financeBookName: string }> {
    // Check if finance book exists
    const financeBook = await financeBookRepository.findById(id);
    if (!financeBook) {
      throw new NotFoundError(`Finance Book ${id} not found`);
    }

    // Soft delete finance book
    await financeBookRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Finance Book',
        financeBook.id,
        `Deleted Finance Book: ${financeBook.financeBookName}`,
        financeBook
      );
    }

    return {
      id: financeBook.id,
      financeBookName: financeBook.financeBookName,
    };
  }
}

export const financeBookService = new FinanceBookService();

