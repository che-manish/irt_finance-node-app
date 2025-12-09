import { db } from '../../config/database';
import { bankAccounts } from '../schema';
import { isNotNull } from 'drizzle-orm';

/**
 * Script to list all unique party IDs from bank accounts
 * Run with: npm run db:seed:list-parties
 */
async function listPartyIds() {
  console.log('🔍 Listing all party IDs from bank accounts...\n');

  try {
    // Get all bank accounts with party information
    const accountsWithParties = await db
      .select({
        partyType: bankAccounts.partyType,
        party: bankAccounts.party,
        accountName: bankAccounts.accountName,
        companyId: bankAccounts.companyId,
      })
      .from(bankAccounts)
      .where(isNotNull(bankAccounts.party));

    if (accountsWithParties.length === 0) {
      console.log('⚠️  No bank accounts with party information found.');
      process.exit(0);
    }

    // Group by party type
    const groupedByType: Record<string, Array<{ party: string; accountName: string }>> = {};

    accountsWithParties.forEach((account) => {
      if (account.partyType && account.party) {
        if (!groupedByType[account.partyType]) {
          groupedByType[account.partyType] = [];
        }
        groupedByType[account.partyType].push({
          party: account.party,
          accountName: account.accountName || 'N/A',
        });
      }
    });

    // Display results
    console.log('📋 Party IDs by Type:\n');
    
    Object.keys(groupedByType).forEach((partyType) => {
      console.log(`\n${partyType}:`);
      console.log('─'.repeat(50));
      
      // Get unique party IDs
      const uniqueParties = Array.from(
        new Set(groupedByType[partyType].map((p) => p.party))
      );

      uniqueParties.forEach((party) => {
        const accounts = groupedByType[partyType].filter((p) => p.party === party);
        console.log(`  • ${party}`);
        accounts.forEach((acc) => {
          console.log(`    └─ ${acc.accountName}`);
        });
      });
    });

    // Summary
    console.log('\n\n📊 Summary:');
    console.log('─'.repeat(50));
    Object.keys(groupedByType).forEach((partyType) => {
      const uniqueCount = new Set(groupedByType[partyType].map((p) => p.party)).size;
      console.log(`  ${partyType}: ${uniqueCount} unique party ID(s)`);
    });

    console.log(`\n✅ Total bank accounts with parties: ${accountsWithParties.length}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error listing party IDs:', error);
    process.exit(1);
  }
}

listPartyIds();

