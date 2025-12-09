import { eq, and, like, or } from 'drizzle-orm';
import { db } from '../../../../../config/database';
import {
  assets,
  Asset,
  NewAsset,
} from '../../../../../db/schema';
import { NotFoundError } from '../../../../../shared/utils/errors';

export class AssetRepository {
  async findAll(filters?: {
    companyId?: string;
    status?: string;
    assetCategory?: string;
    location?: string;
    search?: string;
    includeInactive?: boolean;
  }): Promise<Asset[]> {
    const conditions = [];

    // Filter out inactive records by default
    if (!filters?.includeInactive) {
      conditions.push(eq(assets.isActive, true));
    }

    if (filters?.companyId) {
      conditions.push(eq(assets.companyId, filters.companyId));
    }

    if (filters?.status) {
      conditions.push(eq(assets.status, filters.status));
    }

    if (filters?.assetCategory) {
      conditions.push(eq(assets.assetCategory, filters.assetCategory));
    }

    if (filters?.location) {
      conditions.push(eq(assets.location, filters.location));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(assets.assetName, `%${filters.search}%`),
          like(assets.itemCode, `%${filters.search}%`),
          like(assets.itemName, `%${filters.search}%`),
          like(assets.namingSeries, `%${filters.search}%`)
        )!
      );
    }

    return db
      .select()
      .from(assets)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(assets.purchaseDate, assets.createdAt);
  }

  async findById(id: string, includeInactive: boolean = false): Promise<Asset | null> {
    const conditions = [eq(assets.id, id)];
    
    // Filter out inactive records by default
    if (!includeInactive) {
      conditions.push(eq(assets.isActive, true));
    }

    const result = await db
      .select()
      .from(assets)
      .where(and(...conditions))
      .limit(1);

    return result[0] || null;
  }

  async create(data: NewAsset): Promise<Asset> {
    const [asset] = await db
      .insert(assets)
      .values({
        ...data,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    if (!asset) {
      throw new Error('Failed to create asset');
    }

    return asset;
  }

  async update(id: string, data: Partial<NewAsset>): Promise<Asset> {
    const [updated] = await db
      .update(assets)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(assets.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundError('Asset not found');
    }

    return updated;
  }

  async delete(id: string): Promise<Asset> {
    // Soft delete by setting isActive to false
    return this.update(id, { isActive: false });
  }

  async submit(id: string): Promise<Asset> {
    return this.update(id, { status: 'Submitted' });
  }

  async cancel(id: string): Promise<Asset> {
    return this.update(id, { status: 'Cancelled' });
  }
}

export const assetRepository = new AssetRepository();

