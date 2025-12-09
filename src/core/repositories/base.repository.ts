import { PgTable } from 'drizzle-orm/pg-core';
import { eq } from 'drizzle-orm';
import { db } from '../../config/database';

export abstract class BaseRepository<T> {
  protected abstract table: PgTable;

  async findById(id: string): Promise<T | null> {
    const result = await db
      .select()
      .from(this.table)
      .where(eq((this.table as any).id, id))
      .limit(1);

    return (result[0] as T) || null;
  }

  async findAll(): Promise<T[]> {
    return db.select().from(this.table) as Promise<T[]>;
  }

  async delete(id: string): Promise<void> {
    await db
      .delete(this.table)
      .where(eq((this.table as any).id, id));
  }
}

