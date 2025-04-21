import { db } from '../db';
import { lureCategories, lureBrands, lures, lureImages } from '../shared/schema';
import { sql } from 'drizzle-orm';

// This script seeds the database with sample lure data

async function seedLures() {
  console.log('Starting lure data seeding...');
  
  try {
    // First, check if categories already exist to avoid duplicates
    const existingCategories = await db.select().from(lureCategories);
    
    if (existingCategories.length === 0) {
      console.log('Seeding lure categories...');
      await db.insert(lureCategories).values([
        { 
          name: 'Crankbaits', 
          description: 'Hard-bodied lures that dive and wobble when retrieved',
          icon: 'Fish',
          order: 1,
          isActive: true
        },
        { 
          name: 'Spinnerbaits', 
          description: 'Lures with rotating blades that create flash and vibration',
          icon: 'Fish',
          order: 2,
          isActive: true
        },
        { 
          name: 'Soft Plastics', 
          description: 'Flexible rubber or silicone-based lures in various shapes',
          icon: 'Fish',
          order: 3,
          isActive: true
        },
        { 
          name: 'Topwater', 
          description: 'Lures designed to float and be retrieved across the water surface',
          icon: 'Fish',
          order: 4,
          isActive: true
        },
        { 
          name: 'Jigs', 
          description: 'Weighted lures with a lead head and skirt or trailer',
          icon: 'Fish',
          order: 5,
          isActive: true
        }
      ]);
      console.log('Lure categories seeded successfully');
    } else {
      console.log('Lure categories already exist, skipping...');
    }
    
    // Check if brands already exist
    const existingBrands = await db.select().from(lureBrands);
    
    if (existingBrands.length === 0) {
      console.log('Seeding lure brands...');
      await db.insert(lureBrands).values([
        { 
          name: 'RiverCraft', 
          description: 'Specializing in premium handcrafted lures for freshwater fishing',
          website: 'https://rivercraft.example.com',
          isActive: true,
          order: 1
        },
        { 
          name: 'BassPro', 
          description: 'Industry-leading manufacturer of bass fishing equipment',
          website: 'https://basspro.example.com',
          isActive: true,
          order: 2
        },
        { 
          name: 'AngleKing', 
          description: 'Innovative fishing gear for serious anglers',
          website: 'https://angleking.example.com',
          isActive: true,
          order: 3
        },
        { 
          name: 'WaterWolf', 
          description: 'Specialized equipment for predator fish targeting',
          website: 'https://waterwolf.example.com',
          isActive: true,
          order: 4
        }
      ]);
      console.log('Lure brands seeded successfully');
    } else {
      console.log('Lure brands already exist, skipping...');
    }
    
    // Fetch the IDs of categories and brands for reference
    const categoriesData = await db.select().from(lureCategories);
    const brandsData = await db.select().from(lureBrands);
    
    // Create a map for easy lookup
    const categoryMap = new Map();
    const brandMap = new Map();
    
    categoriesData.forEach(cat => categoryMap.set(cat.name, cat.id));
    brandsData.forEach(brand => brandMap.set(brand.name, brand.id));
    
    // Check if lures already exist
    const existingLures = await db.select().from(lures);
    
    if (existingLures.length === 0) {
      console.log('Seeding lures...');
      
      // Insert lures
      const sampleLures = [
        {
          name: 'Deep Diver Crankbait',
          description: 'This deep-diving crankbait features a realistic fish pattern and dives to 15-20 feet. Perfect for targeting bass in deeper structures.',
          categoryId: categoryMap.get('Crankbaits'),
          brandId: brandMap.get('RiverCraft'),
          manufacturer: 'RiverCraft Lures',
          price: 12.99,
          size: '3.5 inch',
          weight: '1/2 oz',
          color: 'Fire Tiger',
          hookSize: '4',
          material: 'ABS Plastic',
          buyUrl: 'https://example.com/buy/deepdiver',
          featured: true,
          viewCount: 0
        },
        {
          name: 'Willow Leaf Spinner',
          description: 'This classic spinnerbait features dual willow leaf blades for maximum flash in clear water conditions. Great for bass and pike.',
          categoryId: categoryMap.get('Spinnerbaits'),
          brandId: brandMap.get('BassPro'),
          manufacturer: 'BassPro Tackle',
          price: 9.99,
          size: '3/8 oz',
          color: 'White/Chartreuse',
          hookSize: '3/0',
          material: 'Silicone Skirt, Metal Frame',
          buyUrl: 'https://example.com/buy/willowspinner',
          featured: true,
          viewCount: 0
        },
        {
          name: 'Senko Worm 5"',
          description: 'The classic soft plastic worm with an irresistible falling action. Can be rigged Texas-style, wacky, or as a jig trailer.',
          categoryId: categoryMap.get('Soft Plastics'),
          brandId: brandMap.get('AngleKing'),
          manufacturer: 'AngleKing Baits',
          price: 6.99,
          size: '5 inch',
          color: 'Watermelon Red',
          material: 'Soft Plastic',
          buyUrl: 'https://example.com/buy/senko',
          featured: false,
          viewCount: 0
        },
        {
          name: 'Walking Topwater Bait',
          description: 'This walk-the-dog style topwater lure creates an enticing side-to-side action that drives predatory fish wild. Equipped with sharp treble hooks.',
          categoryId: categoryMap.get('Topwater'),
          brandId: brandMap.get('WaterWolf'),
          manufacturer: 'WaterWolf Tackle',
          price: 14.99,
          size: '4 inch',
          weight: '3/4 oz',
          color: 'Bone',
          hookSize: '2',
          material: 'ABS Plastic',
          buyUrl: 'https://example.com/buy/topwalker',
          featured: true,
          viewCount: 0
        },
        {
          name: 'Flippin Jig 1/2 oz',
          description: 'This heavy-duty jig is perfect for flipping into thick cover and vegetation. Features a weed guard and premium silicone skirt.',
          categoryId: categoryMap.get('Jigs'),
          brandId: brandMap.get('BassPro'),
          manufacturer: 'BassPro Tackle',
          price: 8.99,
          size: '1/2 oz',
          color: 'Black/Blue',
          hookSize: '4/0',
          material: 'Lead Head, Silicone Skirt',
          buyUrl: 'https://example.com/buy/flippinjig',
          featured: false,
          viewCount: 0
        }
      ];
      
      // Insert lures
      const insertedLures = await db.insert(lures).values(sampleLures).returning();
      console.log(`${insertedLures.length} lures seeded successfully`);
      
      // Now add images for the lures
      console.log('Seeding lure images...');
      
      // Prepare image data
      const imageData = [];
      for (const lure of insertedLures) {
        // Get image path based on category
        let imagePath = '/lure-images/default.svg'; // Default fallback
        
        if (lure.categoryId === categoryMap.get('Crankbaits')) {
          imagePath = '/lure-images/crankbait.svg';
        } else if (lure.categoryId === categoryMap.get('Spinnerbaits')) {
          imagePath = '/lure-images/spinnerbait.svg';
        } else if (lure.categoryId === categoryMap.get('Soft Plastics')) {
          imagePath = '/lure-images/softplastic.svg';
        } else if (lure.categoryId === categoryMap.get('Topwater')) {
          imagePath = '/lure-images/topwater.svg';
        } else if (lure.categoryId === categoryMap.get('Jigs')) {
          imagePath = '/lure-images/jig.svg';
        }
        
        imageData.push({
          lureId: lure.id,
          imageUrl: imagePath,
          isPrimary: true,
          order: 0,
          title: lure.name,
          description: `Primary image for ${lure.name}`
        });
      }
      
      if (imageData.length > 0) {
        await db.insert(lureImages).values(imageData);
        console.log(`${imageData.length} lure images seeded successfully`);
      }
    } else {
      console.log('Lures already exist, skipping...');
    }
    
    console.log('Lure data seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding lure data:', error);
  }
}

// Run the seeding function
seedLures().then(() => {
  console.log('Seeding script complete');
  process.exit(0);
}).catch(error => {
  console.error('Seeding script failed:', error);
  process.exit(1);
});