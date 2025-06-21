import { db } from "../server/db/index.js";
import { 
  forumCategories, 
  achievementCategories,
  achievements,
  milestones
} from "../db/schema.js";

async function seedForumData() {
  console.log("Seeding forum and community data...");

  try {
    // Create forum categories
    const categories = [
      {
        name: "General Fishing",
        description: "General discussion about fishing techniques, tips, and experiences",
        slug: "general-fishing",
        position: 1
      },
      {
        name: "Bass Fishing",
        description: "Everything about bass fishing - techniques, spots, and gear",
        slug: "bass-fishing", 
        position: 2
      },
      {
        name: "Creek Reports",
        description: "Share your creek fishing reports and conditions",
        slug: "creek-reports",
        position: 3
      },
      {
        name: "Gear & Equipment",
        description: "Discuss fishing gear, lures, rods, and equipment",
        slug: "gear-equipment",
        position: 4
      },
      {
        name: "Tutorials & Tips",
        description: "Share and learn fishing techniques and tutorials",
        slug: "tutorials-tips",
        position: 5
      }
    ];

    for (const category of categories) {
      await db.insert(forumCategories).values(category).onConflictDoNothing();
    }

    // Create achievement categories
    const achievementCats = [
      {
        name: "Fishing Master",
        description: "Achievements for fishing skills and catches",
        iconUrl: "/icons/fishing.png",
        color: "#3b82f6"
      },
      {
        name: "Community Leader", 
        description: "Achievements for community participation",
        iconUrl: "/icons/community.png",
        color: "#10b981"
      },
      {
        name: "Explorer",
        description: "Achievements for exploring new waters",
        iconUrl: "/icons/explore.png", 
        color: "#8b5cf6"
      },
      {
        name: "Knowledge Keeper",
        description: "Achievements for sharing knowledge and tutorials",
        iconUrl: "/icons/knowledge.png",
        color: "#f59e0b"
      }
    ];

    const insertedAchievementCats = [];
    for (const cat of achievementCats) {
      const [inserted] = await db.insert(achievementCategories).values(cat).returning();
      insertedAchievementCats.push(inserted);
    }

    // Create sample achievements
    const achievementData = [
      {
        categoryId: insertedAchievementCats[0].id,
        name: "First Catch",
        description: "Submit your first catch to the community",
        criteria: { catches: 1 },
        bassCoinsReward: 50,
        rarity: "common"
      },
      {
        categoryId: insertedAchievementCats[0].id,
        name: "Bass Master",
        description: "Catch 10 bass in different creeks",
        criteria: { bass_catches: 10, unique_creeks: true },
        bassCoinsReward: 200,
        rarity: "rare"
      },
      {
        categoryId: insertedAchievementCats[1].id,
        name: "Helpful Community Member",
        description: "Receive 50 likes on your forum posts",
        criteria: { forum_likes: 50 },
        bassCoinsReward: 100,
        rarity: "uncommon"
      },
      {
        categoryId: insertedAchievementCats[2].id,
        name: "Creek Explorer",
        description: "Fish in 20 different creeks",
        criteria: { unique_creeks: 20 },
        bassCoinsReward: 150,
        rarity: "uncommon"
      },
      {
        categoryId: insertedAchievementCats[3].id,
        name: "Tutorial Creator",
        description: "Create your first fishing tutorial",
        criteria: { tutorials_created: 1 },
        bassCoinsReward: 75,
        rarity: "common"
      }
    ];

    for (const achievement of achievementData) {
      await db.insert(achievements).values(achievement).onConflictDoNothing();
    }

    // Create sample milestones
    const milestoneData = [
      {
        name: "Daily Angler",
        description: "Fish for 7 consecutive days",
        category: "fishing",
        type: "streak",
        targetValue: 7,
        metric: "daily_fishing_streak",
        bassCoinsReward: 100,
        isRepeatable: true
      },
      {
        name: "Catch Counter",
        description: "Submit 100 total catches",
        category: "fishing", 
        type: "count",
        targetValue: 100,
        metric: "total_catches",
        bassCoinsReward: 500,
        isRepeatable: false
      },
      {
        name: "Community Contributor",
        description: "Create 10 forum posts",
        category: "community",
        type: "count", 
        targetValue: 10,
        metric: "forum_posts",
        bassCoinsReward: 200,
        isRepeatable: true
      },
      {
        name: "Creek Master",
        description: "Fish in 50 different creeks",
        category: "exploration",
        type: "unique",
        targetValue: 50, 
        metric: "unique_creeks_fished",
        bassCoinsReward: 300,
        isRepeatable: false
      },
      {
        name: "Tutorial Master",
        description: "Create 5 published tutorials",
        category: "knowledge",
        type: "count",
        targetValue: 5,
        metric: "published_tutorials",
        bassCoinsReward: 250,
        isRepeatable: false
      }
    ];

    for (const milestone of milestoneData) {
      await db.insert(milestones).values(milestone).onConflictDoNothing();
    }

    console.log("✅ Forum and community data seeded successfully!");

  } catch (error) {
    console.error("❌ Error seeding forum data:", error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  await seedForumData();
  process.exit(0);
}

export { seedForumData };