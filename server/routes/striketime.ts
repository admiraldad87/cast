import express from 'express';
import { db } from '../../db/index.js';
import { 
  strikeTimeHoroscopes, 
  userLocations, 
  users,
  weatherAlerts,
  lures,
  lurePrices,
  lureSources
} from '../../shared/schema.js';
import { creeks } from '../../db/schema.js';
import { eq, and, sql, desc, asc, isNotNull } from 'drizzle-orm';
import OpenAI from 'openai';
// Authentication middleware - we'll use the auth check from the main server

const router = express.Router();

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Solunar calculation helper
function calculateSolunarTimes(latitude: number, longitude: number, date: Date) {
  // Simplified solunar calculation based on moon phases and sun position
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  
  // Basic moon phase calculation (simplified)
  const totalDays = Math.floor((year - 1900) * 365.25) + Math.floor((month - 1) * 30.44) + day;
  const moonPhase = (totalDays % 29.5) / 29.5;
  
  // Calculate major and minor feeding times
  const sunrise = 6.5 + (longitude / 15); // Simplified sunrise calculation
  const sunset = 18.5 + (longitude / 15); // Simplified sunset calculation
  
  // Major feeding times (90 minutes each)
  const majorPeriod1Start = sunrise - 0.75;
  const majorPeriod1End = sunrise + 0.75;
  const majorPeriod2Start = sunset - 0.75;
  const majorPeriod2End = sunset + 0.75;
  
  // Minor feeding times (30 minutes each) based on moon position
  const moonriseOffset = moonPhase * 24; // Simplified moonrise time
  const minorPeriod1Start = (moonriseOffset + 6) % 24;
  const minorPeriod1End = minorPeriod1Start + 0.5;
  const minorPeriod2Start = (moonriseOffset + 18) % 24;
  const minorPeriod2End = minorPeriod2Start + 0.5;
  
  return {
    major: [
      { start: formatTime(majorPeriod1Start), end: formatTime(majorPeriod1End), type: 'major' },
      { start: formatTime(majorPeriod2Start), end: formatTime(majorPeriod2End), type: 'major' }
    ],
    minor: [
      { start: formatTime(minorPeriod1Start), end: formatTime(minorPeriod1End), type: 'minor' },
      { start: formatTime(minorPeriod2Start), end: formatTime(minorPeriod2End), type: 'minor' }
    ],
    moonPhase: moonPhase < 0.25 ? 'new' : moonPhase < 0.5 ? 'waxing' : moonPhase < 0.75 ? 'full' : 'waning',
    quality: moonPhase < 0.1 || moonPhase > 0.9 ? 'excellent' : moonPhase < 0.4 || moonPhase > 0.6 ? 'good' : 'fair'
  };
}

function formatTime(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayHour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${displayHour}:${m.toString().padStart(2, '0')} ${period}`;
}

// Generate AI-powered forecast text using OpenAI
async function generateForecastText(
  creek: any, 
  weatherConditions: string, 
  solunarTimes: any, 
  fishingScore: number,
  alerts: any[],
  lureRecommendations: any[]
): Promise<string> {
  try {
    console.log('Starting OpenAI forecast generation for creek:', creek.name);
    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const response = await Promise.race([
      openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are an expert fishing guide and solunar analyst creating personalized fishing forecasts. Generate engaging, professional forecasts that combine scientific solunar data with practical fishing advice. Be encouraging and specific about timing, techniques, and lure choices."
          },
          {
            role: "user",
            content: `Create a fishing forecast for ${creek.name} today with these conditions:

Fishing Score: ${fishingScore}/10
Weather: ${weatherConditions}
Moon Phase: ${solunarTimes.moonPhase}
Solunar Quality: ${solunarTimes.quality}
Major Feeding Times: ${solunarTimes.major.map(t => `${t.start}-${t.end}`).join(', ')}
Minor Feeding Times: ${solunarTimes.minor.map(t => `${t.start}-${t.end}`).join(', ')}

${creek.baselineDepth ? 
  `Water Conditions: Baseline depth ${creek.baselineDepth}ft` : 
  'Water Conditions: Normal levels expected'}

${alerts.length > 0 ? `Weather Alerts: ${alerts.map(a => a.event).join(', ')}` : 'No weather alerts'}

Top Lure Recommendations: ${lureRecommendations.map(l => `${l.name} ${l.brand ? `by ${l.brand}` : ''} (${l.primaryColor}/${l.secondaryColor})${l.price ? ` - $${l.price}` : ''}${l.priceInfo ? ` - lowest: $${l.priceInfo.price}` : ''}`).join(', ')}

Write a 3-4 sentence engaging forecast that mentions the best times, recommended techniques, and why today's conditions are favorable or challenging. Include specific lure suggestions and timing advice.`
          }
        ],
        max_tokens: 300,
        temperature: 0.7
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('OpenAI request timeout')), 15000)
      )
    ]) as any;

    return response.choices[0].message.content || "Excellent fishing opportunities await today! Prime feeding times and optimal conditions make this a perfect day to get on the water.";
  } catch (error) {
    console.error('OpenAI forecast generation error:', error);
    // Fallback to simplified forecast if OpenAI fails
    return `${fishingScore >= 7 ? 'Excellent' : fishingScore >= 5 ? 'Good' : 'Fair'} fishing conditions at ${creek.name} today! Prime strike time is ${solunarTimes.major[0].start} during the major feeding period. ${solunarTimes.moonPhase} moon phase creates ${solunarTimes.quality} solunar activity. Focus on ${lureRecommendations[0]?.name || 'proven lures'} in ${lureRecommendations[0]?.primaryColor || 'natural'} colors.`;
  }
}

// Get top 5 lures with pricing and tracker data for area
async function getTopLuresForArea(creekId: number, weatherConditions: string, solunarQuality: string) {
  try {
    // Get creek information to determine water type and target species
    const creek = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId))
      .limit(1);
    
    const creekData = creek[0];
    
    // Use internal fetch to get lures from the API endpoint
    const response = await fetch('http://localhost:5000/api/lures-simple/lures?limit=5');
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }
    const topLures = await response.json();
    
    // Transform API data to enhanced recommendation format
    const lureRecommendations = topLures.map((lure) => {
      return {
        id: lure.id,
        name: lure.name,
        brand: lure.brand,
        slug: lure.slug,
        primaryColor: lure.color || 'Natural',
        secondaryColor: generateSecondaryColor(lure.color || 'Natural'),
        description: lure.description || 'Effective fishing lure',
        imageUrl: lure.featuredImage || lure.imageUrl,
        weight: lure.weight,
        length: lure.length,
        price: lure.price,
        averageRating: lure.averageRating,
        reviewCount: lure.reviewCount,
        reason: generateSmartLureReason(lure, weatherConditions, solunarQuality, creekData),
        priceInfo: lure.hasPriceData ? { 
          price: lure.price, 
          currency: 'USD', 
          isInStock: true,
          retailer: 'Multiple Sources'
        } : null,
        trackerUrl: lure.slug ? `/lures/${lure.slug}` : `/lures/${lure.id}`, // Link to your lure tracker page
        shopUrl: lure.hasPriceData && lure.slug ? `/lures/${lure.slug}` : null // Direct link to shopping options
      };
    });
    
    console.log(`🎣 Successfully generated ${lureRecommendations.length} lure recommendations`);
    console.log('Sample lure URLs:', lureRecommendations[0] ? {
      slug: lureRecommendations[0].slug,
      trackerUrl: lureRecommendations[0].trackerUrl,
      shopUrl: lureRecommendations[0].shopUrl
    } : 'No lures');
    return lureRecommendations;
  } catch (error) {
    console.error('Error getting lures for area:', error);
    // Return fallback static recommendations if API fails
    return [
      {
        id: 1,
        name: "Versatile Spinnerbait",
        brand: "Local Favorite",
        slug: "versatile-spinnerbait",
        primaryColor: "Chartreuse",
        secondaryColor: "White",
        description: "Reliable all-around performer",
        imageUrl: "/images/lures/spinnerbait.jpg",
        weight: "3/8 oz",
        length: "4\"",
        price: 8.99,
        averageRating: 4.2,
        reviewCount: 150,
        reason: generateSmartLureReason({name: "Spinnerbait", color: "Chartreuse", brand: "Local"}, weatherConditions, solunarQuality, creekData),
        priceInfo: { price: 8.99, currency: 'USD', isInStock: true, retailer: 'Local Shops' },
        trackerUrl: "/lures/versatile-spinnerbait",
        shopUrl: "/lures/versatile-spinnerbait"
      }
    ];
  }
}

function generateSecondaryColor(primaryColor: string): string {
  const colorPairs: { [key: string]: string } = {
    'Natural': 'Chartreuse',
    'Black': 'Blue',
    'White': 'Red',
    'Green': 'Orange',
    'Blue': 'Silver',
    'Red': 'Black',
    'Chartreuse': 'Black',
    'Silver': 'Blue',
    'Orange': 'Black',
    'Purple': 'Silver'
  };
  
  return colorPairs[primaryColor] || 'Natural';
}

function generateSmartLureReason(lure: any, weatherConditions: string, solunarQuality: string, creek: any): string {
  const colorDesc = (lure.color || 'natural').toLowerCase();
  const brandName = lure.brand || 'Quality';
  const rating = lure.averageRating ? ` (${lure.averageRating}★)` : '';
  
  // Generate contextual reasons based on conditions
  const weatherReasons = {
    'stormy': [
      `${brandName} construction handles tough weather conditions${rating}`,
      `Proven storm performer with ${colorDesc} visibility advantages${rating}`,
      `Reliable action in turbulent water with this ${colorDesc} pattern${rating}`
    ],
    'favorable': [
      `Perfect ${colorDesc} coloration for clear water conditions${rating}`,
      `${brandName} quality excels in today's favorable conditions${rating}`,
      `Optimal ${colorDesc} profile for current water clarity${rating}`
    ]
  };
  
  const solunarReasons = {
    'excellent': [
      `Peak feeding activity makes this ${colorDesc} ${brandName} lure ideal${rating}`,
      `Excellent solunar timing perfect for this proven ${colorDesc} choice${rating}`
    ],
    'good': [
      `Good solunar activity enhances this ${colorDesc} lure's effectiveness${rating}`,
      `Solid feeding windows make this ${brandName} a smart choice${rating}`
    ],
    'fair': [
      `Fair solunar conditions call for proven performers like this ${colorDesc} ${brandName}${rating}`,
      `Steady action needed today - this ${colorDesc} lure delivers${rating}`
    ]
  };
  
  // Select appropriate reason category
  const weatherKey = weatherConditions.includes('storm') ? 'stormy' : 'favorable';
  const solunarKey = solunarQuality as keyof typeof solunarReasons;
  
  const availableReasons = [
    ...weatherReasons[weatherKey],
    ...(solunarReasons[solunarKey] || solunarReasons.fair)
  ];
  
  return availableReasons[Math.floor(Math.random() * availableReasons.length)];
}

// Get or generate daily forecast for creek
router.get('/creek/:creekId', async (req, res) => {
  try {
    const creekId = parseInt(req.params.creekId);
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // Check if forecast already exists for today
    const existingForecast = await db
      .select()
      .from(strikeTimeHoroscopes)
      .where(and(
        eq(strikeTimeHoroscopes.creekId, creekId),
        eq(strikeTimeHoroscopes.date, today)
      ))
      .limit(1);
    
    if (existingForecast.length > 0) {
      return res.json(existingForecast[0]);
    }
    
    // Get creek information
    const creek = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId))
      .limit(1);
    
    if (creek.length === 0) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    const creekData = creek[0];
    
    // Get weather alerts for area
    const alerts = await db
      .select()
      .from(weatherAlerts)
      .where(and(
        eq(weatherAlerts.stateCode, creekData.state),
        sql`${weatherAlerts.expires} > NOW()`
      ));
    
    // Calculate solunar times
    const solunarTimes = calculateSolunarTimes(
      parseFloat(creekData.latitude), 
      parseFloat(creekData.longitude), 
      new Date()
    );
    
    // Generate fishing score (1-10) based on multiple factors
    let fishingScore = 5; // Base score
    
    // Moon phase bonus
    if (solunarTimes.quality === 'excellent') fishingScore += 2;
    else if (solunarTimes.quality === 'good') fishingScore += 1;
    
    // Weather conditions (simplified)
    const weatherConditions = alerts.length > 0 ? 'stormy conditions' : 'favorable weather';
    if (weatherConditions.includes('favorable')) fishingScore += 1;
    
    // Water level impact based on baseline data
    if (creekData.baselineDepth) {
      // Since we don't have real-time depth, assume normal conditions for baseline
      fishingScore += 1; // Favorable baseline conditions
    }
    
    // Cap the score
    fishingScore = Math.min(10, Math.max(1, fishingScore));
    
    // Get lure recommendations with pricing data
    const lureRecommendations = await getTopLuresForArea(creekId, weatherConditions, solunarTimes.quality);
    
    // Generate forecast text using OpenAI
    const forecastText = await generateForecastText(
      creekData,
      weatherConditions,
      solunarTimes,
      fishingScore,
      alerts,
      lureRecommendations
    );
    
    // Save new forecast
    const newForecast = await db
      .insert(strikeTimeHoroscopes)
      .values({
        creekId,
        date: today,
        horoscopeText: forecastText,
        fishingScore,
        weatherConditions,
        solunarTimes: solunarTimes,
        lureRecommendations: lureRecommendations,
        alertsIncluded: alerts
      })
      .returning();
    
    res.json(newForecast[0]);
    
  } catch (error) {
    console.error('Error generating StrikeTime forecast:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      hint: error.hint
    });
    res.status(500).json({ 
      error: 'Failed to generate forecast',
      details: error.message 
    });
  }
});

// Generate new forecast endpoint (explicit generation)
router.post('/generate/:creekId', async (req, res) => {
  try {
    console.log('🎯 Generate forecast endpoint called for creek:', req.params.creekId);
    const creekId = parseInt(req.params.creekId);
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    
    console.log('🎯 Generating forecast for creek ID:', creekId, 'on date:', today);
    
    // Delete existing forecast for today if it exists
    await db
      .delete(strikeTimeHoroscopes)
      .where(and(
        eq(strikeTimeHoroscopes.creekId, creekId),
        eq(strikeTimeHoroscopes.date, today)
      ));
    
    console.log('🎯 Deleted existing forecast, now generating new one...');
    
    // Get creek information
    const creek = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId))
      .limit(1);
    
    if (creek.length === 0) {
      console.log('🎯 Creek not found for ID:', creekId);
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    const creekData = creek[0];
    console.log('🎯 Found creek:', creekData.name);
    
    // Get weather alerts for area
    const alerts = await db
      .select()
      .from(weatherAlerts)
      .where(and(
        eq(weatherAlerts.stateCode, creekData.state),
        sql`${weatherAlerts.expires} > NOW()`
      ));
    
    console.log('🎯 Found weather alerts:', alerts.length);
    
    // Calculate solunar times
    const solunarTimes = calculateSolunarTimes(
      parseFloat(creekData.latitude), 
      parseFloat(creekData.longitude), 
      new Date()
    );
    
    console.log('🎯 Generated solunar times:', solunarTimes);
    
    // Generate fishing score (1-10) based on multiple factors
    let fishingScore = 5; // Base score
    
    // Moon phase bonus
    if (solunarTimes.quality === 'excellent') fishingScore += 2;
    else if (solunarTimes.quality === 'good') fishingScore += 1;
    
    // Weather conditions (simplified)
    const weatherConditions = alerts.length > 0 ? 'stormy conditions' : 'favorable weather';
    if (weatherConditions.includes('favorable')) fishingScore += 1;
    
    // Water level impact based on baseline data
    if (creekData.baselineDepth) {
      fishingScore += 1; // Favorable baseline conditions
    }
    
    // Cap the score
    fishingScore = Math.min(10, Math.max(1, fishingScore));
    
    console.log('🎯 Generated fishing score:', fishingScore);
    
    // Get lure recommendations with pricing data
    const lureRecommendations = await getTopLuresForArea(creekId, weatherConditions, solunarTimes.quality);
    console.log('🎯 Generated lure recommendations:', lureRecommendations.length, 'lures');
    
    // Generate forecast text using OpenAI
    console.log('🎯 Calling OpenAI to generate forecast text...');
    const forecastText = await generateForecastText(
      creekData,
      weatherConditions,
      solunarTimes,
      fishingScore,
      alerts,
      lureRecommendations
    );
    
    console.log('🎯 OpenAI forecast text generated:', forecastText.substring(0, 100) + '...');
    
    // Save new forecast
    const newForecast = await db
      .insert(strikeTimeHoroscopes)
      .values({
        creekId,
        date: today,
        horoscopeText: forecastText,
        fishingScore,
        weatherConditions,
        solunarTimes: solunarTimes,
        lureRecommendations: lureRecommendations,
        alertsIncluded: alerts
      })
      .returning();
    
    console.log('🎯 New forecast saved successfully with ID:', newForecast[0].id);
    
    res.json(newForecast[0]);
    
  } catch (error) {
    console.error('🎯 Error in generate forecast endpoint:', error);
    console.error('🎯 Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      hint: error.hint
    });
    res.status(500).json({ 
      error: 'Failed to generate forecast',
      details: error.message 
    });
  }
});

// Get user's saved locations
router.get('/locations', async (req, res) => {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const userId = req.user!.id;
    
    const locations = await db
      .select({
        id: userLocations.id,
        name: userLocations.name,
        latitude: userLocations.latitude,
        longitude: userLocations.longitude,
        isDefault: userLocations.isDefault,
        creek: creeks
      })
      .from(userLocations)
      .leftJoin(creeks, eq(userLocations.creekId, creeks.id))
      .where(eq(userLocations.userId, userId))
      .orderBy(desc(userLocations.isDefault), userLocations.name);
    
    res.json(locations);
  } catch (error) {
    console.error('Error fetching user locations:', error);
    res.status(500).json({ error: 'Failed to fetch locations' });
  }
});

// Save a new location for user
router.post('/locations', async (req, res) => {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const userId = req.user!.id;
    const { name, latitude, longitude, creekId, isDefault } = req.body;
    
    // If this is set as default, unset other defaults
    if (isDefault) {
      await db
        .update(userLocations)
        .set({ isDefault: false })
        .where(eq(userLocations.userId, userId));
    }
    
    const newLocation = await db
      .insert(userLocations)
      .values({
        userId,
        name,
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        creekId: creekId || null,
        isDefault: isDefault || false
      })
      .returning();
    
    res.json(newLocation[0]);
  } catch (error) {
    console.error('Error saving user location:', error);
    res.status(500).json({ error: 'Failed to save location' });
  }
});

// Find nearest creek to coordinates
router.get('/nearest-creek', async (req, res) => {
  try {
    const { lat, lon } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }
    
    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    
    // Find nearest creek using simple distance calculation (approximate but sufficient)
    const nearestCreek = await db.execute(sql`
      SELECT 
        id, name, usgs_id, latitude, longitude,
        sqrt(
          power(CAST(latitude AS FLOAT) - ${latitude}, 2) + 
          power(CAST(longitude AS FLOAT) - ${longitude}, 2)
        ) as distance
      FROM creeks 
      WHERE latitude IS NOT NULL 
        AND longitude IS NOT NULL
        AND usgs_id IS NOT NULL
        AND latitude != ''
        AND longitude != ''
      ORDER BY distance
      LIMIT 1
    `);
    
    if (nearestCreek.rows.length === 0) {
      return res.status(404).json({ error: 'No creeks found' });
    }
    
    res.json(nearestCreek.rows[0]);
  } catch (error) {
    console.error('Error finding nearest creek:', error);
    res.status(500).json({ error: 'Failed to find nearest creek' });
  }
});

// Get lure recommendations for a creek
router.get('/lure-recommendations/:creekId', async (req, res) => {
  try {
    const creekId = parseInt(req.params.creekId);
    
    // Get top lures for the creek from the database
    const topLures = await getTopLuresForArea(creekId, 'favorable', 'excellent');
    
    if (!topLures || topLures.length === 0) {
      return res.status(404).json({ error: 'No lure recommendations found' });
    }
    
    res.json({
      creekId,
      recommendations: topLures,
      count: topLures.length,
      generated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error fetching lure recommendations:', error);
    res.status(500).json({ 
      error: 'Failed to fetch lure recommendations',
      details: error.message 
    });
  }
});

export default router;