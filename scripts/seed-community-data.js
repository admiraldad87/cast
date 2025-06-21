import { db } from "../db/index.js";
import { 
  forumCategories, 
  forumTopics,
  forumPosts,
  userTutorials,
  tutorialSteps,
  catchSubmissions,
  achievementCategories,
  achievements,
  milestones,
  communityHighlights,
  featuredContent,
  users
} from "../db/schema.js";
import { eq } from "drizzle-orm";

async function seedCommunityData() {
  console.log("🌱 Seeding community data...");

  try {
    // Get admin user
    const [adminUser] = await db.select().from(users).where(eq(users.username, "admin")).limit(1);
    
    if (!adminUser) {
      console.log("❌ Admin user not found, creating sample user");
      return;
    }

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
      }
    ];

    for (const category of categories) {
      await db.insert(forumCategories).values(category).onConflictDoNothing();
    }

    // Get created categories
    const createdCategories = await db.select().from(forumCategories);
    
    // Create sample forum topics
    const sampleTopics = [
      {
        categoryId: createdCategories[0].id,
        title: "Best Bass Fishing Techniques for Beginners",
        content: "What are your go-to techniques when teaching someone new to bass fishing?",
        authorId: adminUser.id,
        isSticky: true,
        slug: "best-bass-fishing-techniques-beginners"
      },
      {
        categoryId: createdCategories[1].id,
        title: "Spring Bass Patterns - What's Working?",
        content: "Share what lures and techniques are working for spring bass in your area!",
        authorId: adminUser.id,
        slug: "spring-bass-patterns-whats-working"
      },
      {
        categoryId: createdCategories[2].id,
        title: "Creek Conditions Update - Ohio Rivers",
        content: "Current conditions and reports from Ohio creek systems",
        authorId: adminUser.id,
        slug: "creek-conditions-update-ohio-rivers"
      }
    ];

    for (const topic of sampleTopics) {
      await db.insert(forumTopics).values(topic).onConflictDoNothing();
    }

    // Create sample tutorials
    const sampleTutorials = [
      {
        title: "How to Tie the Perfect Texas Rig",
        description: "Learn to tie one of the most effective bass fishing rigs",
        category: "Techniques",
        difficulty: "beginner",
        estimatedTime: 15,
        thumbnailUrl: "/images/texas-rig-tutorial.jpg",
        isFeatured: true,
        authorId: adminUser.id
      },
      {
        title: "Reading Water: Finding Bass in New Areas",
        description: "Master the art of reading water structure to locate bass",
        category: "Knowledge",
        difficulty: "intermediate", 
        estimatedTime: 30,
        thumbnailUrl: "/images/reading-water-tutorial.jpg",
        authorId: adminUser.id
      }
    ];

    for (const tutorial of sampleTutorials) {
      await db.insert(userTutorials).values(tutorial).onConflictDoNothing();
    }

    // Create community highlights
    const highlights = [
      {
        title: "Record 8lb Bass Caught at Mosquito Creek!",
        description: "Amazing catch shared by community member with detailed technique breakdown",
        highlightType: "catch",
        contentId: 1,
        contentType: "catch_submission",
        imageUrl: "/images/record-bass-catch.jpg",
        userId: adminUser.id,
        isApproved: true,
        approvedBy: adminUser.id,
        approvedAt: new Date(),
        position: 1
      },
      {
        title: "Master Class: Advanced Creek Fishing Techniques",
        description: "Comprehensive tutorial on fishing small creek systems effectively",
        highlightType: "tutorial",
        contentId: 1,
        contentType: "user_tutorial",
        imageUrl: "/images/creek-fishing-master.jpg",
        userId: adminUser.id,
        isApproved: true,
        approvedBy: adminUser.id,
        approvedAt: new Date(),
        position: 2
      }
    ];

    for (const highlight of highlights) {
      await db.insert(communityHighlights).values(highlight).onConflictDoNothing();
    }

    console.log("✅ Community data seeded successfully!");
    console.log(`- Created ${categories.length} forum categories`);
    console.log(`- Created ${sampleTopics.length} forum topics`);  
    console.log(`- Created ${sampleTutorials.length} sample tutorials`);
    console.log(`- Created ${highlights.length} community highlights`);

  } catch (error) {
    console.error("❌ Error seeding community data:", error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  await seedCommunityData();
  process.exit(0);
}

export { seedCommunityData };