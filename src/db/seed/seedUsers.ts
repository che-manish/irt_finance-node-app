import { db } from '../../config/database';
import { users, companies } from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

async function seedUsers() {
  console.log('👤 Starting user seed...');

  try {
    // Get first company (or create one if none exists)
    const existingCompanies = await db.select().from(companies).limit(1);
    
    if (existingCompanies.length === 0) {
      console.log('⚠️  No companies found. Please run the main seed script first.');
      return;
    }

    const company = existingCompanies[0];
    const defaultPassword = 'User@123';
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    // Default users
    const userData = [
      {
        email: 'admin@example.com',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin' as const,
        companyId: company.id,
        isActive: true,
      },
      {
        email: 'accountant@example.com',
        password: hashedPassword,
        firstName: 'John',
        lastName: 'Accountant',
        role: 'accountant' as const,
        companyId: company.id,
        isActive: true,
      },
      {
        email: 'viewer@example.com',
        password: hashedPassword,
        firstName: 'Jane',
        lastName: 'Viewer',
        role: 'viewer' as const,
        companyId: company.id,
        isActive: true,
      },
      {
        email: 'user@example.com',
        password: hashedPassword,
        firstName: 'Bob',
        lastName: 'User',
        role: 'user' as const,
        companyId: company.id,
        isActive: true,
      },
    ];

    // Check if users already exist
    for (const user of userData) {
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, user.email))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(users).values({
          id: createId(),
          ...user,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        console.log(`✅ Created user: ${user.email} (${user.role})`);
      } else {
        console.log(`⏭️  User already exists: ${user.email}`);
      }
    }

    console.log(`\n✅ User seed completed!`);
    console.log(`\n📝 Default login credentials:`);
    console.log(`   Email: admin@example.com`);
    console.log(`   Password: ${defaultPassword}`);
    console.log(`\n   Email: accountant@example.com`);
    console.log(`   Password: ${defaultPassword}`);
    console.log(`\n   Email: viewer@example.com`);
    console.log(`   Password: ${defaultPassword}`);
    console.log(`\n   Email: user@example.com`);
    console.log(`   Password: ${defaultPassword}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding users:', error);
    process.exit(1);
  }
}

seedUsers();

