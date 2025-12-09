import { db } from '../../../../../config/database';
import {
  salesTaxesAndChargesTemplates,
  salesTaxesAndCharges,
  SalesTaxesAndChargesTemplate,
  NewSalesTaxesAndChargesTemplate,
  NewSalesTaxesAndCharges,
} from '../../../../../db/schema';
import { eq, and } from 'drizzle-orm';

export class SalesTaxesAndChargesTemplateRepository {
  /**
   * Find all sales taxes and charges templates with filters
   */
  async findAll(filters?: {
    companyId?: string;
    taxCategoryId?: string;
    isDefault?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ data: SalesTaxesAndChargesTemplate[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(salesTaxesAndChargesTemplates.isActive, true)];

    if (filters?.companyId) {
      conditions.push(eq(salesTaxesAndChargesTemplates.companyId, filters.companyId));
    }

    if (filters?.taxCategoryId) {
      conditions.push(eq(salesTaxesAndChargesTemplates.taxCategoryId, filters.taxCategoryId));
    }

    if (filters?.isDefault !== undefined) {
      conditions.push(eq(salesTaxesAndChargesTemplates.isDefault, filters.isDefault));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(salesTaxesAndChargesTemplates)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(salesTaxesAndChargesTemplates.title, salesTaxesAndChargesTemplates.createdAt),
      db
        .select({ count: salesTaxesAndChargesTemplates.id })
        .from(salesTaxesAndChargesTemplates)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as SalesTaxesAndChargesTemplate[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find sales taxes and charges template by ID
   */
  async findById(id: string): Promise<SalesTaxesAndChargesTemplate | null> {
    const [template] = await db
      .select()
      .from(salesTaxesAndChargesTemplates)
      .where(and(eq(salesTaxesAndChargesTemplates.id, id), eq(salesTaxesAndChargesTemplates.isActive, true)))
      .limit(1);
    return template || null;
  }

  /**
   * Find taxes by template ID
   */
  async findTaxesByTemplateId(templateId: string) {
    return db
      .select()
      .from(salesTaxesAndCharges)
      .where(eq(salesTaxesAndCharges.salesTaxesAndChargesTemplateId, templateId))
      .orderBy(salesTaxesAndCharges.createdAt);
  }

  /**
   * Check if template with tax category exists for company
   */
  async findTemplateByTaxCategory(companyId: string, taxCategoryId: string, excludeId?: string): Promise<SalesTaxesAndChargesTemplate | null> {
    const conditions = [
      eq(salesTaxesAndChargesTemplates.companyId, companyId),
      eq(salesTaxesAndChargesTemplates.taxCategoryId, taxCategoryId),
      eq(salesTaxesAndChargesTemplates.isActive, true),
    ];

    if (excludeId) {
      conditions.push(eq(salesTaxesAndChargesTemplates.id, excludeId));
    }

    const [template] = await db
      .select()
      .from(salesTaxesAndChargesTemplates)
      .where(and(...conditions))
      .limit(1);
    return template || null;
  }

  /**
   * Find default template for company
   */
  async findDefaultTemplate(companyId: string, excludeId?: string): Promise<SalesTaxesAndChargesTemplate | null> {
    const conditions = [
      eq(salesTaxesAndChargesTemplates.companyId, companyId),
      eq(salesTaxesAndChargesTemplates.isDefault, true),
      eq(salesTaxesAndChargesTemplates.isActive, true),
    ];

    if (excludeId) {
      conditions.push(eq(salesTaxesAndChargesTemplates.id, excludeId));
    }

    const [template] = await db
      .select()
      .from(salesTaxesAndChargesTemplates)
      .where(and(...conditions))
      .limit(1);
    return template || null;
  }

  /**
   * Unset default for all templates in company (except excludeId)
   */
  async unsetDefaultForCompany(companyId: string, excludeId: string): Promise<void> {
    await db
      .update(salesTaxesAndChargesTemplates)
      .set({ isDefault: false, updatedAt: new Date() })
      .where(
        and(
          eq(salesTaxesAndChargesTemplates.companyId, companyId),
          eq(salesTaxesAndChargesTemplates.isDefault, true),
          eq(salesTaxesAndChargesTemplates.id, excludeId)
        )
      );
  }

  /**
   * Create sales taxes and charges template with taxes
   */
  async create(
    templateData: NewSalesTaxesAndChargesTemplate,
    taxes?: NewSalesTaxesAndCharges[]
  ): Promise<SalesTaxesAndChargesTemplate> {
    return await db.transaction(async (tx) => {
      // If setting as default, unset other defaults
      if (templateData.isDefault) {
        await tx
          .update(salesTaxesAndChargesTemplates)
          .set({ isDefault: false, updatedAt: new Date() })
          .where(
            and(
              eq(salesTaxesAndChargesTemplates.companyId, templateData.companyId),
              eq(salesTaxesAndChargesTemplates.isDefault, true)
            )
          );
      }

      const [template] = await tx.insert(salesTaxesAndChargesTemplates).values(templateData).returning();

      if (taxes && taxes.length > 0) {
        const taxesToInsert = taxes.map((tax) => ({
          ...tax,
          salesTaxesAndChargesTemplateId: template.id,
        })) as NewSalesTaxesAndCharges[];
        await tx.insert(salesTaxesAndCharges).values(taxesToInsert);
      }

      return template;
    });
  }

  /**
   * Update sales taxes and charges template with taxes
   */
  async update(
    id: string,
    templateData: Partial<NewSalesTaxesAndChargesTemplate>,
    taxes?: NewSalesTaxesAndCharges[]
  ): Promise<SalesTaxesAndChargesTemplate> {
    return await db.transaction(async (tx) => {
      // If setting as default, unset other defaults
      if (templateData.isDefault) {
        const existing = await tx
          .select()
          .from(salesTaxesAndChargesTemplates)
          .where(eq(salesTaxesAndChargesTemplates.id, id))
          .limit(1);
        if (existing.length > 0) {
          await tx
            .update(salesTaxesAndChargesTemplates)
            .set({ isDefault: false, updatedAt: new Date() })
            .where(
              and(
                eq(salesTaxesAndChargesTemplates.companyId, existing[0].companyId),
                eq(salesTaxesAndChargesTemplates.isDefault, true),
                eq(salesTaxesAndChargesTemplates.id, id)
              )
            );
        }
      }

      const [template] = await tx
        .update(salesTaxesAndChargesTemplates)
        .set({ ...templateData, updatedAt: new Date() })
        .where(eq(salesTaxesAndChargesTemplates.id, id))
        .returning();

      if (taxes !== undefined) {
        // Delete existing taxes
        await tx.delete(salesTaxesAndCharges).where(eq(salesTaxesAndCharges.salesTaxesAndChargesTemplateId, id));

        // Insert new taxes
        if (taxes.length > 0) {
          const taxesToInsert = taxes.map((tax) => ({
            ...tax,
            salesTaxesAndChargesTemplateId: id,
          })) as NewSalesTaxesAndCharges[];
          await tx.insert(salesTaxesAndCharges).values(taxesToInsert);
        }
      }

      return template;
    });
  }

  /**
   * Soft delete sales taxes and charges template (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(salesTaxesAndChargesTemplates)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(salesTaxesAndChargesTemplates.id, id));
  }
}

export const salesTaxesAndChargesTemplateRepository = new SalesTaxesAndChargesTemplateRepository();

