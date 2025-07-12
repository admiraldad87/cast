import express from 'express';
import { db } from '../../db/index.js';
import { 
  strikeTimeHoroscopes, 
  userLocations, 
  users,
  weatherAlerts,
  lures
} from '../../shared/schema.js';
import { creeks } from '../../db/schema.js';
import { eq, and, sql, desc, asc } from 'drizzle-orm';
// Authentication middleware - we'll use the auth check from the main server

const router = express.Router();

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

// Generate horoscope text based on conditions
function generateHoroscopeText(
  creek: any, 
  weatherConditions: string, 
  solunarTimes: any, 
  fishingScore: number,
  alerts: any[]
): string {
  const scoreDescriptions = {
    9: "Absolutely phenomenal", 8: "Excellent", 7: "Very good", 6: "Good", 
    5: "Fair", 4: "Below average", 3: "Poor", 2: "Very poor", 1: "Extremely poor"
  };
  
  const scoreDesc = scoreDescriptions[fishingScore as keyof typeof scoreDescriptions] || "Average";
  const bestTime = solunarTimes.major[0];
  const moonPhase = solunarTimes.moonPhase;
  
  let horoscope = `${scoreDesc} fishing conditions await you today at ${creek.name}! `;
  
  // Weather-based advice
  if (weatherConditions.includes('overcast')) {
    horoscope += "The overcast skies create perfect low-light conditions that bass love. ";
  } else if (weatherConditions.includes('sunny')) {
    horoscope += "Bright conditions suggest deeper water and structure fishing will be most productive. ";
  } else if (weatherConditions.includes('rain')) {
    horoscope += "Light rain can trigger aggressive feeding behavior - perfect for topwater action! ";
  }
  
  // Moon phase advice
  if (moonPhase === 'new' || moonPhase === 'full') {
    horoscope += "The " + moonPhase + " moon phase creates strong solunar influence for peak feeding activity. ";
  }
  
  // Best time recommendation
  horoscope += `Prime strike time begins at ${bestTime.start} during the major feeding period. `;
  
  // Water conditions
  if (creek.currentDepth && creek.baselineDepth) {
    const depthRatio = parseFloat(creek.currentDepth) / parseFloat(creek.baselineDepth);
    if (depthRatio > 1.2) {
      horoscope += "Higher water levels provide excellent cover - try spinnerbaits and chatterbaits. ";
    } else if (depthRatio < 0.8) {
      horoscope += "Lower water concentrates fish in deeper holes - focus on main channels and drops. ";
    } else {
      horoscope += "Perfect water levels create ideal fishing throughout the entire water column. ";
    }
  }
  
  // Weather alerts impact
  if (alerts.length > 0) {
    const severityLevels = alerts.map(a => a.severity).join(', ');
    horoscope += `Weather alerts in effect (${severityLevels}) may impact fishing safety - check conditions before heading out. `;
  }
  
  // Closing motivational line
  const closingLines = [
    "Trust your instincts and let the solunar magic guide your casts!",
    "Today's cosmic alignment favors patient anglers with confident presentations.",
    "The stars align for memorable catches - make every cast count!",
    "Nature's rhythm calls for bold fishing decisions today.",
    "Let the natural feeding cycles work in your favor!"
  ];
  
  horoscope += closingLines[Math.floor(Math.random() * closingLines.length)];
  
  return horoscope;
}

// Get top 5 lures with colors for area
async function getTopLuresForArea(creekId: number) {
  // Get popular lures - this would be enhanced with actual usage data
  const topLures = await db
    .select({
      id: lures.id,
      name: lures.name,
      color: lures.color,
      colorDescription: lures.colorDescription,
      categoryId: lures.categoryId,
      imageUrl: lures.imageUrl
    })
    .from(lures)
    .where(eq(lures.isActive, true))
    .orderBy(desc(lures.averageRating))
    .limit(5);
  
  // Add color variations for each lure
  const lureRecommendations = topLures.map(lure => ({
    id: lure.id,
    name: lure.name,
    primaryColor: lure.color || 'Natural',
    secondaryColor: generateSecondaryColor(lure.color || 'Natural'),
    description: lure.colorDescription || 'Versatile color pattern',
    imageUrl: lure.imageUrl,
    reason: generateLureReason(lure.name, lure.color)
  }));
  
  return lureRecommendations;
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

function generateLureReason(lureName: string, color: string): string {
  const reasons = [
    `Perfect ${color.toLowerCase()} coloration matches current water conditions`,
    `Proven producer in similar conditions with ${color.toLowerCase()} patterns`,
    `Local favorite that consistently delivers with this color combination`,
    `Ideal action and ${color.toLowerCase()} profile for today's solunar timing`,
    `Top performer during similar weather with this ${color.toLowerCase()} scheme`
  ];
  
  return reasons[Math.floor(Math.random() * reasons.length)];
}

// Get or generate daily horoscope for creek
router.get('/creek/:creekId', async (req, res) => {
  try {
    const creekId = parseInt(req.params.creekId);
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // Check if horoscope already exists for today
    const existingHoroscope = await db
      .select()
      .from(strikeTimeHoroscopes)
      .where(and(
        eq(strikeTimeHoroscopes.creekId, creekId),
        eq(strikeTimeHoroscopes.date, today)
      ))
      .limit(1);
    
    if (existingHoroscope.length > 0) {
      return res.json(existingHoroscope[0]);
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
    
    // Water level impact
    if (creekData.currentDepth && creekData.baselineDepth) {
      const depthRatio = parseFloat(creekData.currentDepth) / parseFloat(creekData.baselineDepth);
      if (depthRatio >= 0.8 && depthRatio <= 1.2) fishingScore += 1; // Ideal range
    }
    
    // Cap the score
    fishingScore = Math.min(10, Math.max(1, fishingScore));
    
    // Get lure recommendations
    const lureRecommendations = await getTopLuresForArea(creekId);
    
    // Generate horoscope text
    const horoscopeText = generateHoroscopeText(
      creekData,
      weatherConditions,
      solunarTimes,
      fishingScore,
      alerts
    );
    
    // Save new horoscope
    const newHoroscope = await db
      .insert(strikeTimeHoroscopes)
      .values({
        creekId,
        date: today,
        horoscopeText,
        fishingScore,
        weatherConditions,
        solunarTimes: solunarTimes,
        lureRecommendations: lureRecommendations,
        alertsIncluded: alerts
      })
      .returning();
    
    res.json(newHoroscope[0]);
    
  } catch (error) {
    console.error('Error generating StrikeTime horoscope:', error);
    res.status(500).json({ error: 'Failed to generate horoscope' });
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
      return res.status(400).json({ error: 'Latitude and longitude required' });
    }
    
    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    
    // Find nearest creek using simple distance calculation (approximate but sufficient)
    const nearestCreek = await db.execute(sql`
      SELECT 
        id, name, "usgsId", state, latitude, longitude,
        sqrt(
          power(CAST(latitude AS FLOAT) - ${latitude}, 2) + 
          power(CAST(longitude AS FLOAT) - ${longitude}, 2)
        ) as distance
      FROM creeks 
      WHERE latitude IS NOT NULL 
        AND longitude IS NOT NULL
        AND "usgsId" IS NOT NULL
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

export default router;