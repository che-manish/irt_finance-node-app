import { db } from '../../config/database';
import { companies } from '../schema';
import { createId } from '@paralleldrive/cuid2';

async function seedCompanies() {
  console.log('🏢 Starting companies seed...');

  try {
    // Check if companies already exist
    const existingCompanies = await db.select().from(companies).limit(1);
    
    if (existingCompanies.length > 0) {
      console.log('⚠️  Companies already exist. Skipping seed.');
      console.log(`   Found ${existingCompanies.length} existing company(ies)`);
      process.exit(0);
    }

    // Generate companies
    const companyData = [
      {
        name: 'Acme Corporation',
        companyName: 'Acme Corporation Ltd',
        abbr: 'ACME',
        defaultCurrency: 'USD',
        country: 'United States',
        isGroup: false,
      },
      {
        name: 'Tech Solutions Inc',
        companyName: 'Tech Solutions Incorporated',
        abbr: 'TSI',
        defaultCurrency: 'USD',
        country: 'United States',
        isGroup: false,
      },
      {
        name: 'Global Trading Co',
        companyName: 'Global Trading Company',
        abbr: 'GTC',
        defaultCurrency: 'USD',
        country: 'United States',
        isGroup: false,
      },
      {
        name: 'Enterprise Group',
        companyName: 'Enterprise Group Holdings',
        abbr: 'EGH',
        defaultCurrency: 'USD',
        country: 'United States',
        isGroup: true,
      },
      {
        name: 'Manufacturing Corp',
        companyName: 'Manufacturing Corporation',
        abbr: 'MC',
        defaultCurrency: 'USD',
        country: 'United States',
        isGroup: false,
      },
    ];

    // Insert companies
    const createdCompanies = [];
    for (const companyFields of companyData) {
      const [company] = await db
        .insert(companies)
        .values({
          id: createId(),
          ...companyFields,
        })
        .returning();

      createdCompanies.push(company);
    }

    console.log(`✅ Created ${createdCompanies.length} companies`);
    console.log(`   - Regular companies: ${companyData.filter(c => !c.isGroup).length}`);
    console.log(`   - Group companies: ${companyData.filter(c => c.isGroup).length}`);
    console.log(`\n✅ Companies seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding companies:', error);
    process.exit(1);
  }
}

seedCompanies();

