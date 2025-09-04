import { db } from '../db-fixed';
import { featureCategories, platformFeatures } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Feature categories data
const categoryData = [
  {
    name: '🎣 Core Fishing Features',
    description: 'Essential fishing-related functionality',
    icon: '🎣',
    color: 'blue',
    position: 1,
  },
  {
    name: '👥 Community & Social Features',
    description: 'User interaction and social features',
    icon: '👥',
    color: 'green',
    position: 2,
  },
  {
    name: '💰 Gamification & Economy',
    description: 'Virtual currency and achievement systems',
    icon: '💰',
    color: 'yellow',
    position: 3,
  },
  {
    name: '📊 Content Management System',
    description: 'CMS and content creation tools',
    icon: '📊',
    color: 'purple',
    position: 4,
  },
  {
    name: '🔧 Administrative Tools',
    description: 'Admin and management functionality',
    icon: '🔧',
    color: 'red',
    position: 5,
  },
  {
    name: '🎨 Customization & Themes',
    description: 'UI customization and theme system',
    icon: '🎨',
    color: 'pink',
    position: 6,
  },
  {
    name: '📱 Integration & APIs',
    description: 'External service integrations',
    icon: '📱',
    color: 'indigo',
    position: 7,
  },
  {
    name: '🔍 Data & Analytics',
    description: 'Data tracking and analytics features',
    icon: '🔍',
    color: 'gray',
    position: 8,
  },
  {
    name: '⚙️ System Management',
    description: 'System administration and maintenance',
    icon: '⚙️',
    color: 'slate',
    position: 9,
  },
  {
    name: '🔒 Security & Authentication',
    description: 'Security features and user authentication',
    icon: '🔒',
    color: 'orange',
    position: 10,
  },
];

// Platform features data organized by category
const getFeaturesByCategory = (categoryIds: Record<string, number>) => [
  // Core Fishing Features
  {
    categoryId: categoryIds['🎣 Core Fishing Features'],
    name: 'Cast Management',
    description: 'Create, edit, view, and share fishing experiences',
    status: 'active',
    priority: 'high',
    version: '2.1',
    userFacing: true,
    requiresAuth: true,
    position: 1,
  },
  {
    categoryId: categoryIds['🎣 Core Fishing Features'],
    name: 'Creek Monitoring',
    description: 'Real-time USGS water data integration with fishability scores',
    status: 'active',
    priority: 'critical',
    version: '3.0',
    userFacing: true,
    requiresAuth: false,
    position: 2,
  },
  {
    categoryId: categoryIds['🎣 Core Fishing Features'],
    name: 'Lure Tracking',
    description: 'Multi-source price monitoring, alerts, and affiliate integration',
    status: 'active',
    priority: 'high',
    version: '2.5',
    userFacing: true,
    requiresAuth: false,
    position: 3,
  },
  {
    categoryId: categoryIds['🎣 Core Fishing Features'],
    name: 'Trip Documentation',
    description: 'Comprehensive trip tracking with photos and catch records',
    status: 'active',
    priority: 'high',
    version: '1.2',
    userFacing: true,
    requiresAuth: true,
    position: 4,
  },
  {
    categoryId: categoryIds['🎣 Core Fishing Features'],
    name: 'Catch Submission',
    description: 'Detailed catch logging with photos and location data',
    status: 'active',
    priority: 'medium',
    version: '1.5',
    userFacing: true,
    requiresAuth: true,
    position: 5,
  },
  {
    categoryId: categoryIds['🎣 Core Fishing Features'],
    name: 'Weather Integration',
    description: 'National Weather Service forecasts and severe weather alerts',
    status: 'active',
    priority: 'critical',
    version: '2.3',
    userFacing: true,
    requiresAuth: false,
    position: 6,
  },

  // Community & Social Features
  {
    categoryId: categoryIds['👥 Community & Social Features'],
    name: 'User Profiles',
    description: 'Multi-tier system (users, creators, admins)',
    status: 'active',
    priority: 'critical',
    version: '2.0',
    userFacing: true,
    requiresAuth: true,
    position: 1,
  },
  {
    categoryId: categoryIds['👥 Community & Social Features'],
    name: 'Creator System',
    description: 'Creator verification, profiles, and import tools',
    status: 'active',
    priority: 'high',
    version: '1.8',
    userFacing: true,
    requiresAuth: true,
    position: 2,
  },
  {
    categoryId: categoryIds['👥 Community & Social Features'],
    name: 'Collections',
    description: 'User-created cast collections with following capability',
    status: 'active',
    priority: 'medium',
    version: '1.3',
    userFacing: true,
    requiresAuth: true,
    position: 3,
  },
  {
    categoryId: categoryIds['👥 Community & Social Features'],
    name: 'Comments & Voting',
    description: 'Full commenting system with vote capabilities',
    status: 'active',
    priority: 'medium',
    version: '1.4',
    userFacing: true,
    requiresAuth: true,
    position: 4,
  },
  {
    categoryId: categoryIds['👥 Community & Social Features'],
    name: 'Follow System',
    description: 'User and creator following relationships',
    status: 'active',
    priority: 'medium',
    version: '1.1',
    userFacing: true,
    requiresAuth: true,
    position: 5,
  },
  {
    categoryId: categoryIds['👥 Community & Social Features'],
    name: 'Forums',
    description: 'Complete forum system with categories and topics',
    status: 'active',
    priority: 'medium',
    version: '2.0',
    userFacing: true,
    requiresAuth: false,
    position: 6,
  },
  {
    categoryId: categoryIds['👥 Community & Social Features'],
    name: 'Awards & Recognition',
    description: 'Cast awards and achievement system',
    status: 'active',
    priority: 'low',
    version: '1.2',
    userFacing: true,
    requiresAuth: true,
    position: 7,
  },

  // Gamification & Economy
  {
    categoryId: categoryIds['💰 Gamification & Economy'],
    name: 'Bass Coins System',
    description: 'Virtual currency with transactions and rewards',
    status: 'active',
    priority: 'high',
    version: '2.4',
    userFacing: true,
    requiresAuth: true,
    position: 1,
  },
  {
    categoryId: categoryIds['💰 Gamification & Economy'],
    name: 'Achievements',
    description: 'User achievement tracking and progression',
    status: 'active',
    priority: 'medium',
    version: '1.6',
    userFacing: true,
    requiresAuth: true,
    position: 2,
  },
  {
    categoryId: categoryIds['💰 Gamification & Economy'],
    name: 'Leaderboards',
    description: 'Bass Coins ranking system with user preferences',
    status: 'active',
    priority: 'medium',
    version: '1.3',
    userFacing: true,
    requiresAuth: false,
    position: 3,
  },
  {
    categoryId: categoryIds['💰 Gamification & Economy'],
    name: 'Tournament System',
    description: 'Tournament creation, participation, and payments',
    status: 'active',
    priority: 'high',
    version: '1.9',
    userFacing: true,
    requiresAuth: true,
    position: 4,
  },

  // Content Management System
  {
    categoryId: categoryIds['📊 Content Management System'],
    name: 'CMS Pages',
    description: 'Dynamic page creation and management',
    status: 'active',
    priority: 'medium',
    version: '2.1',
    userFacing: false,
    requiresAuth: true,
    position: 1,
  },
  {
    categoryId: categoryIds['📊 Content Management System'],
    name: 'Blog System',
    description: 'Full blog with categories and permissions',
    status: 'active',
    priority: 'medium',
    version: '1.7',
    userFacing: true,
    requiresAuth: false,
    position: 2,
  },
  {
    categoryId: categoryIds['📊 Content Management System'],
    name: 'Menu Management',
    description: 'Dynamic navigation menu system',
    status: 'active',
    priority: 'low',
    version: '1.2',
    userFacing: false,
    requiresAuth: true,
    position: 3,
  },
  {
    categoryId: categoryIds['📊 Content Management System'],
    name: 'FAQ System',
    description: 'Question and answer management',
    status: 'active',
    priority: 'low',
    version: '1.1',
    userFacing: true,
    requiresAuth: false,
    position: 4,
  },
  {
    categoryId: categoryIds['📊 Content Management System'],
    name: 'SEO Management',
    description: 'Meta tags and search optimization',
    status: 'active',
    priority: 'medium',
    version: '1.4',
    userFacing: false,
    requiresAuth: true,
    position: 5,
  },
  {
    categoryId: categoryIds['📊 Content Management System'],
    name: 'Media Library',
    description: 'Centralized media management and organization',
    status: 'active',
    priority: 'medium',
    version: '1.5',
    userFacing: false,
    requiresAuth: true,
    position: 6,
  },

  // Administrative Tools
  {
    categoryId: categoryIds['🔧 Administrative Tools'],
    name: 'User Management',
    description: 'User roles, permissions, and verification',
    status: 'active',
    priority: 'critical',
    version: '2.2',
    userFacing: false,
    requiresAuth: true,
    position: 1,
  },
  {
    categoryId: categoryIds['🔧 Administrative Tools'],
    name: 'Content Moderation',
    description: 'Cast approval, featured content management',
    status: 'active',
    priority: 'high',
    version: '1.8',
    userFacing: false,
    requiresAuth: true,
    position: 2,
  },
  {
    categoryId: categoryIds['🔧 Administrative Tools'],
    name: 'Site Settings',
    description: 'Global platform configuration',
    status: 'active',
    priority: 'medium',
    version: '1.6',
    userFacing: false,
    requiresAuth: true,
    position: 3,
  },
  {
    categoryId: categoryIds['🔧 Administrative Tools'],
    name: 'Redirect Management',
    description: '301/302 redirect system with tracking',
    status: 'active',
    priority: 'low',
    version: '1.3',
    userFacing: false,
    requiresAuth: true,
    position: 4,
  },
  {
    categoryId: categoryIds['🔧 Administrative Tools'],
    name: 'Email System',
    description: 'SendGrid integration with diagnostics',
    status: 'active',
    priority: 'medium',
    version: '1.4',
    userFacing: false,
    requiresAuth: true,
    position: 5,
  },
  {
    categoryId: categoryIds['🔧 Administrative Tools'],
    name: 'Notification System',
    description: 'Push notifications and site-wide announcements',
    status: 'active',
    priority: 'high',
    version: '2.1',
    userFacing: true,
    requiresAuth: false,
    position: 6,
  },

  // Customization & Themes
  {
    categoryId: categoryIds['🎨 Customization & Themes'],
    name: 'Theme System',
    description: 'User-selectable themes and customization',
    status: 'active',
    priority: 'low',
    version: '1.2',
    userFacing: true,
    requiresAuth: false,
    position: 1,
  },
  {
    categoryId: categoryIds['🎨 Customization & Themes'],
    name: 'Template Management',
    description: 'Dynamic page templates',
    status: 'active',
    priority: 'low',
    version: '1.1',
    userFacing: false,
    requiresAuth: true,
    position: 2,
  },
  {
    categoryId: categoryIds['🎨 Customization & Themes'],
    name: 'UI Components',
    description: 'Reusable component library',
    status: 'active',
    priority: 'medium',
    version: '2.0',
    userFacing: false,
    requiresAuth: false,
    position: 3,
  },

  // Integration & APIs
  {
    categoryId: categoryIds['📱 Integration & APIs'],
    name: 'Social Authentication',
    description: 'TikTok, Google, Facebook OAuth',
    status: 'active',
    priority: 'critical',
    version: '2.3',
    userFacing: true,
    requiresAuth: false,
    position: 1,
  },
  {
    categoryId: categoryIds['📱 Integration & APIs'],
    name: 'External APIs',
    description: 'USGS, National Weather Service integration',
    status: 'active',
    priority: 'critical',
    version: '2.4',
    userFacing: false,
    requiresAuth: false,
    position: 2,
  },
  {
    categoryId: categoryIds['📱 Integration & APIs'],
    name: 'WordPress Integration',
    description: 'Content synchronization capabilities',
    status: 'beta',
    priority: 'low',
    version: '0.8',
    userFacing: false,
    requiresAuth: true,
    position: 3,
  },
  {
    categoryId: categoryIds['📱 Integration & APIs'],
    name: 'Payment Processing',
    description: 'Stripe and PayPal integration',
    status: 'active',
    priority: 'high',
    version: '1.5',
    userFacing: true,
    requiresAuth: true,
    position: 4,
  },
  {
    categoryId: categoryIds['📱 Integration & APIs'],
    name: 'Push Notifications',
    description: 'Service worker and notification management',
    status: 'active',
    priority: 'medium',
    version: '1.7',
    userFacing: true,
    requiresAuth: true,
    position: 5,
  },

  // Data & Analytics
  {
    categoryId: categoryIds['🔍 Data & Analytics'],
    name: 'Price Monitoring',
    description: 'Automated lure price tracking across sources',
    status: 'active',
    priority: 'high',
    version: '2.2',
    userFacing: true,
    requiresAuth: false,
    position: 1,
  },
  {
    categoryId: categoryIds['🔍 Data & Analytics'],
    name: 'Creek Reports',
    description: 'User-generated creek condition reports',
    status: 'active',
    priority: 'medium',
    version: '1.6',
    userFacing: true,
    requiresAuth: true,
    position: 2,
  },
  {
    categoryId: categoryIds['🔍 Data & Analytics'],
    name: 'Weather Alerts',
    description: 'Automated monitoring and user notifications',
    status: 'active',
    priority: 'high',
    version: '2.1',
    userFacing: true,
    requiresAuth: false,
    position: 3,
  },
  {
    categoryId: categoryIds['🔍 Data & Analytics'],
    name: 'Admin Analytics',
    description: 'Comprehensive dashboard and reporting',
    status: 'active',
    priority: 'medium',
    version: '1.8',
    userFacing: false,
    requiresAuth: true,
    position: 4,
  },
  {
    categoryId: categoryIds['🔍 Data & Analytics'],
    name: 'Testing & Debugging',
    description: 'Built-in diagnostic and testing tools',
    status: 'active',
    priority: 'low',
    version: '1.4',
    userFacing: false,
    requiresAuth: true,
    position: 5,
  },

  // System Management
  {
    categoryId: categoryIds['⚙️ System Management'],
    name: 'Background Jobs',
    description: 'Automated tasks and scheduled operations',
    status: 'active',
    priority: 'high',
    version: '2.0',
    userFacing: false,
    requiresAuth: false,
    position: 1,
  },
  {
    categoryId: categoryIds['⚙️ System Management'],
    name: 'Rate Limiting',
    description: 'Bot detection and API protection (including ChatGPT integration)',
    status: 'active',
    priority: 'high',
    version: '1.3',
    userFacing: false,
    requiresAuth: false,
    position: 2,
  },
  {
    categoryId: categoryIds['⚙️ System Management'],
    name: 'Email Diagnostics',
    description: 'Email delivery monitoring and troubleshooting',
    status: 'active',
    priority: 'medium',
    version: '1.2',
    userFacing: false,
    requiresAuth: true,
    position: 3,
  },
  {
    categoryId: categoryIds['⚙️ System Management'],
    name: 'Cron Jobs',
    description: 'Scheduled task management',
    status: 'active',
    priority: 'medium',
    version: '1.5',
    userFacing: false,
    requiresAuth: true,
    position: 4,
  },
  {
    categoryId: categoryIds['⚙️ System Management'],
    name: 'Database Management',
    description: 'Schema management and data integrity',
    status: 'active',
    priority: 'critical',
    version: '2.1',
    userFacing: false,
    requiresAuth: true,
    position: 5,
  },

  // Security & Authentication
  {
    categoryId: categoryIds['🔒 Security & Authentication'],
    name: 'Multi-Factor Authentication',
    description: 'Phone verification and security',
    status: 'beta',
    priority: 'high',
    version: '0.9',
    userFacing: true,
    requiresAuth: true,
    position: 1,
  },
  {
    categoryId: categoryIds['🔒 Security & Authentication'],
    name: 'Permission System',
    description: 'Granular feature and content permissions',
    status: 'active',
    priority: 'critical',
    version: '2.0',
    userFacing: false,
    requiresAuth: true,
    position: 2,
  },
  {
    categoryId: categoryIds['🔒 Security & Authentication'],
    name: 'Bot Protection',
    description: 'Smart bot detection with ChatGPT compatibility',
    status: 'active',
    priority: 'high',
    version: '1.1',
    userFacing: false,
    requiresAuth: false,
    position: 3,
  },
  {
    categoryId: categoryIds['🔒 Security & Authentication'],
    name: 'JWT Security',
    description: 'Token-based authentication system',
    status: 'active',
    priority: 'critical',
    version: '2.2',
    userFacing: false,
    requiresAuth: false,
    position: 4,
  },
];

export async function seedFeatures() {
  try {
    console.log('🌱 Starting feature seeding process...');

    // First, insert categories
    console.log('📁 Creating feature categories...');
    const insertedCategories = [];
    
    for (const category of categoryData) {
      const [existingCategory] = await db
        .select()
        .from(featureCategories)
        .where(eq(featureCategories.name, category.name));

      if (!existingCategory) {
        const [newCategory] = await db
          .insert(featureCategories)
          .values(category)
          .returning();
        insertedCategories.push(newCategory);
        console.log(`✅ Created category: ${newCategory.name}`);
      } else {
        insertedCategories.push(existingCategory);
        console.log(`⚠️  Category already exists: ${existingCategory.name}`);
      }
    }

    // Create category ID mapping
    const categoryIds: Record<string, number> = {};
    insertedCategories.forEach(cat => {
      categoryIds[cat.name] = cat.id;
    });

    // Then, insert features
    console.log('🎯 Creating platform features...');
    const featuresList = getFeaturesByCategory(categoryIds);
    let createdCount = 0;
    let existingCount = 0;

    for (const featureData of featuresList) {
      const [existingFeature] = await db
        .select()
        .from(platformFeatures)
        .where(eq(platformFeatures.name, featureData.name));

      if (!existingFeature) {
        await db
          .insert(platformFeatures)
          .values(featureData);
        createdCount++;
        console.log(`✅ Created feature: ${featureData.name}`);
      } else {
        existingCount++;
        console.log(`⚠️  Feature already exists: ${existingFeature.name}`);
      }
    }

    console.log('\n🎉 Feature seeding completed!');
    console.log(`📊 Summary:`);
    console.log(`   • Categories: ${insertedCategories.length} total`);
    console.log(`   • Features: ${createdCount} created, ${existingCount} already existed`);
    console.log(`   • Total features: ${featuresList.length}`);

  } catch (error) {
    console.error('❌ Error during feature seeding:', error);
    throw error;
  }
}

// Run seeder if called directly
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

if (import.meta.url === `file://${process.argv[1]}`) {
  seedFeatures()
    .then(() => {
      console.log('✅ Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    });
}