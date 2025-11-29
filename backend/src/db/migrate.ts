// Migration script - can be run manually if needed
// The migrations are automatically run on server start via connection.ts

import { initDatabase } from './connection';

async function migrate() {
  try {
    await initDatabase();
    console.log('✅ Migrations completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrate();


