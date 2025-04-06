// Database verification script
// Run this in the new Replit to verify that your database migration was successful

const { db } = require('../server/db');
const { count } = require('drizzle-orm');
const schema = require('../shared/schema');

async function verifyDatabase() {
  console.log('🔍 Starting database verification...');
  
  try {
    // Check connection
    console.log('Checking database connection...');
    await db.execute('SELECT 1');
    console.log('✅ Database connection successful');
    
    // Verify tables exist
    console.log('\nVerifying database tables:');
    
    const tableChecks = [
      { name: 'users', table: schema.users },
      { name: 'creators', table: schema.creators },
      { name: 'creator_followers', table: schema.creatorFollowers },
      { name: 'categories', table: schema.categories },
      { name: 'casts', table: schema.casts },
      { name: 'collections', table: schema.collections },
      { name: 'collection_follows', table: schema.collectionFollows },
      { name: 'collection_items', table: schema.collectionItems },
      { name: 'comments', table: schema.comments },
      { name: 'comment_votes', table: schema.commentVotes },
      { name: 'award_types', table: schema.awardTypes },
      { name: 'awards', table: schema.awards },
      { name: 'menu_items', table: schema.menuItems },
      { name: 'counties', table: schema.counties },
      { name: 'creeks', table: schema.creeks },
      { name: 'statistics', table: schema.statistics },
      { name: 'blogs', table: schema.blogs },
      { name: 'blog_permissions', table: schema.blogPermissions },
      { name: 'blog_categories', table: schema.blogCategories },
      { name: 'permissions', table: schema.permissions },
      { name: 'feature_permissions', table: schema.featurePermissions },
      { name: 'page_permissions', table: schema.pagePermissions },
      { name: 'bass_coins_balance', table: schema.bassCoinsBalance },
      { name: 'bass_coins_transactions', table: schema.bassCoinsTransactions },
      { name: 'bass_coins_settings', table: schema.bassCoinsSettings },
      { name: 'bass_coins_feature_rewards', table: schema.bassCoinsFeatureRewards },
      { name: 'creator_verification_requests', table: schema.creatorVerificationRequests },
      { name: 'notifications', table: schema.notifications },
      { name: 'site_settings', table: schema.siteSettings }
    ];
    
    for (const { name, table } of tableChecks) {
      try {
        const result = await db.select({ count: count() }).from(table);
        const recordCount = result[0].count;
        console.log(`✅ Table ${name}: exists with ${recordCount} records`);
      } catch (err) {
        console.error(`❌ Table ${name}: error - ${err.message}`);
      }
    }
    
    // Check for admin user
    console.log('\nVerifying admin user:');
    const adminUsers = await db.select().from(schema.users).where(eb => eb.eq(schema.users.isAdmin, true));
    if (adminUsers.length > 0) {
      console.log(`✅ Found ${adminUsers.length} admin user(s)`);
    } else {
      console.log('⚠️ No admin users found - you may need to create one');
    }
    
    // Check permissions
    console.log('\nVerifying permissions:');
    const permissionCount = await db.select({ count: count() }).from(schema.permissions);
    console.log(`✅ Found ${permissionCount[0].count} permissions`);
    
    console.log('\n🎉 Database verification complete!');
    
  } catch (error) {
    console.error('❌ Database verification failed:', error);
  } finally {
    process.exit(0);
  }
}

verifyDatabase();