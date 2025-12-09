import { db } from '../../../../../config/database';
import {
  purchaseTaxesAndChargesTemplates,
  purchaseTaxesAndCharges,
  PurchaseTaxesAndChargesTemplate,
  NewPurchaseTaxesAndChargesTemplate,
  NewPurchaseTaxesAndCharges,
} from '../../../../../db/schema';
import { eq, and, ne } from 'drizzle-orm';

export class PurchaseTaxesAndChargesTemplateRepository {
  /**
   * Find all purchase taxes and charges templates with filters
   */
  async findAll(filters?: {
    companyId?: string;
    taxCategoryId?: string;
    isDefault?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ data: PurchaseTaxesAndChargesTemplate[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(purchaseTaxesAndChargesTemplates.isActive, true)];

    if (filters?.companyId) {
      conditions.push(eq(purchaseTaxesAndChargesTemplates.companyId, filters.companyId));
    }

    if (filters?.taxCategoryId) {
      conditions.push(eq(purchaseTaxesAndChargesTemplates.taxCategoryId, filters.taxCategoryId));
    }

    if (filters?.isDefault !== undefined) {
      conditions.push(eq(purchaseTaxesAndChargesTemplates.isDefault, filters.isDefault));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(purchaseTaxesAndChargesTemplates)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(purchaseTaxesAndChargesTemplates.title, purchaseTaxesAndChargesTemplates.createdAt),
      db
        .select({ count: purchaseTaxesAndChargesTemplates.id })
        .from(purchaseTaxesAndChargesTemplates)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as PurchaseTaxesAndChargesTemplate[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find purchase taxes and charges template by ID
   */
  async findById(id: string): Promise<PurchaseTaxesAndChargesTemplate | null> {
    const [template] = await db
      .select()
      .from(purchaseTaxesAndChargesTemplates)
      .where(and(eq(purchaseTaxesAndChargesTemplates.id, id), eq(purchaseTaxesAndChargesTemplates.isActive, true)))
      .limit(1);
    return template || null;
  }

  /**
   * Find taxes by template ID
   */
  async findTaxesByTemplateId(templateId: string) {
    return db
      .select()
      .from(purchaseTaxesAndCharges)
      .where(eq(purchaseTaxesAndCharges.purchaseTaxesAndChargesTemplateId, templateId))
      .orderBy(purchaseTaxesAndCharges.createdAt);
  }

  /**
   * Check if template with tax category exists for company
   */
  async findTemplateByTaxCategory(companyId: string, taxCategoryId: string, excludeId?: string): Promise<PurchaseTaxesAndChargesTemplate | null> {
    const conditions = [
      eq(purchaseTaxesAndChargesTemplates.companyId, companyId),
      eq(purchaseTaxesAndChargesTemplates.taxCategoryId, taxCategoryId),
      eq(purchaseTaxesAndChargesTemplates.isActive, true),
    ];

    if (excludeId) {
      conditions.push(ne(purchaseTaxesAndChargesTemplates.id, excludeId));
    }

    const [template] = await db
      .select()
      .from(purchaseTaxesAndChargesTemplates)
      .where(and(...conditions))
      .limit(1);
    return template || null;
  }

  /**
   * Find default template for company
   */
  async findDefaultTemplate(companyId: string, excludeId?: string): Promise<PurchaseTaxesAndChargesTemplate | null> {
    const conditions = [
      eq(purchaseTaxesAndChargesTemplates.companyId, companyId),
      eq(purchaseTaxesAndChargesTemplates.isDefault, true),
      eq(purchaseTaxesAndChargesTemplates.isActive, true),
    ];

    if (excludeId) {
      conditions.push(ne(purchaseTaxesAndChargesTemplates.id, excludeId));
    }

    const [template] = await db
      .select()
      .from(purchaseTaxesAndChargesTemplates)
      .where(and(...conditions))
      .limit(1);
    return template || null;
  }

  /**
   * Create purchase taxes and charges template with taxes
   */
  async create(
    templateData: NewPurchaseTaxesAndChargesTemplate,
    taxes?: NewPurchaseTaxesAndCharges[]
  ): Promise<PurchaseTaxesAndChargesTemplate> {
    return await db.transaction(async (tx) => {
      // If setting as default, unset other defaults
      if (templateData.isDefault) {
        await tx
          .update(purchaseTaxesAndChargesTemplates)
          .set({ isDefault: false, updatedAt: new Date() })
          .where(
            and(
              eq(purchaseTaxesAndChargesTemplates.companyId, templateData.companyId),
              eq(purchaseTaxesAndChargesTemplates.isDefault, true)
            )
          );
      }

      const [template] = await tx.insert(purchaseTaxesAndChargesTemplates).values(templateData).returning();

      if (taxes && taxes.length > 0) {
        const taxesToInsert = taxes.map((tax) => ({
          ...tax,
          purchaseTaxesAndChargesTemplateId: template.id,
        })) as NewPurchaseTaxesAndCharges[];
        await tx.insert(purchaseTaxesAndCharges).values(taxesToInsert);
      }

      return template;
    });
  }

  /**
   * Update purchase taxes and charges template with taxes
   */
  async update(
    id: string,
    templateData: Partial<NewPurchaseTaxesAndChargesTemplate>,
    taxes?: NewPurchaseTaxesAndCharges[]
  ): Promise<PurchaseTaxesAndChargesTemplate> {
    return await db.transaction(async (tx) => {
      // If setting as default, unset other defaults
      if (templateData.isDefault) {
        const existing = await tx
          .select()
          .from(purchaseTaxesAndChargesTemplates)
          .where(eq(purchaseTaxesAndChargesTemplates.id, id))
          .limit(1);
        if (existing.length > 0) {
          await tx
            .update(purchaseTaxesAndChargesTemplates)
            .set({ isDefault: false, updatedAt: new Date() })
            .where(
              and(
                eq(purchaseTaxesAndChargesTemplates.companyId, existing[0].companyId),
                eq(purchaseTaxesAndChargesTemplates.isDefault, true),
                ne(purchaseTaxesAndChargesTemplates.id, id)
              )
            );
        }
      }

      const [template] = await tx
        .update(purchaseTaxesAndChargesTemplates)
        .set({ ...templateData, updatedAt: new Date() })
        .where(eq(purchaseTaxesAndChargesTemplates.id, id))
        .returning();

      if (taxes !== undefined) {
        // Delete existing taxes
        await tx.delete(purchaseTaxesAndCharges).where(eq(purchaseTaxesAndCharges.purchaseTaxesAndChargesTemplateId, id));

        // Insert new taxes
        if (taxes.length > 0) {
          const taxesToInsert = taxes.map((tax) => ({
            ...tax,
            purchaseTaxesAndChargesTemplateId: id,
          })) as NewPurchaseTaxesAndCharges[];
          await tx.insert(purchaseTaxesAndCharges).values(taxesToInsert);
        }
      }

      return template;
    });
  }

  /**
   * Soft delete purchase taxes and charges template (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(purchaseTaxesAndChargesTemplates)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(purchaseTaxesAndChargesTemplates.id, id));
  }
}

export const purchaseTaxesAndChargesTemplateRepository = new PurchaseTaxesAndChargesTemplateRepository();

