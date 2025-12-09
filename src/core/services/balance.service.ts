import { db } from '../../config/database';
import { glEntries, accounts } from '../../db/schema';
import { eq, and, lte, sql } from 'drizzle-orm';

export class BalanceService {
  /**
   * Calculate account balance from GL Entries
   */
  async getAccountBalance(
    accountId: string,
    asOfDate?: Date,
    companyId?: string
  ): Promise<number> {
    const conditions = [eq(glEntries.accountId, accountId)];

    if (asOfDate) {
      conditions.push(lte(glEntries.postingDate, asOfDate.toISOString().split('T')[0]));
    }

    if (companyId) {
      conditions.push(eq(glEntries.companyId, companyId));
    }

    const result = await db
      .select({
        balance: sql<number>`SUM(${glEntries.debit} - ${glEntries.credit})`,
      })
      .from(glEntries)
      .where(and(...conditions));

    return Number(result[0]?.balance || 0);
  }

  /**
   * Calculate balance for multiple accounts
   */
  async getAccountBalances(
    accountIds: string[],
    asOfDate?: Date,
    companyId?: string
  ): Promise<Record<string, number>> {
    const balances: Record<string, number> = {};

    await Promise.all(
      accountIds.map(async (accountId) => {
        balances[accountId] = await this.getAccountBalance(accountId, asOfDate, companyId);
      })
    );

    return balances;
  }

  /**
   * Calculate total balance for a group account (including children)
   */
  async getGroupAccountBalance(
    accountId: string,
    asOfDate?: Date,
    companyId?: string
  ): Promise<number> {
    // Get the account
    const account = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    if (!account[0] || !account[0].isGroup) {
      return this.getAccountBalance(accountId, asOfDate, companyId);
    }

    // Get all child accounts recursively
    const childAccounts = await this.getChildAccounts(accountId);
    const allAccountIds = [accountId, ...childAccounts.map((acc) => acc.id)];

    // Calculate total balance
    let totalBalance = 0;
    for (const accId of allAccountIds) {
      const balance = await this.getAccountBalance(accId, asOfDate, companyId);
      totalBalance += balance;
    }

    return totalBalance;
  }

  /**
   * Get all child accounts recursively
   */
  private async getChildAccounts(parentId: string): Promise<typeof accounts.$inferSelect[]> {
    const children = await db
      .select()
      .from(accounts)
      .where(eq(accounts.parentAccountId, parentId));

    const allChildren: typeof accounts.$inferSelect[] = [...children];

    for (const child of children) {
      if (child.isGroup) {
        const grandChildren = await this.getChildAccounts(child.id);
        allChildren.push(...grandChildren);
      }
    }

    return allChildren;
  }
}

export const balanceService = new BalanceService();

