import type { Express } from "express";
import { db } from "@db";
import {
  casts,
  creators,
  categories,
  comments,
  collections,
  users,
  statistics
} from "@db/schema";
import { eq, and, sql, or } from "drizzle-orm";
import { format, startOfDay, subDays } from "date-fns";

// Store current statistics with proper date handling
await db
  .insert(statistics)
  .values({
    date: sql`${today}::date`,
    totalUsers,
    totalCasts,
    totalCreators,
    totalCollections,
    totalComments,
    totalLikes,
    activeUsers: weeklyActiveUsers,
    topCategories,
  })
  .onConflictDoUpdate({
    target: [statistics.date],
    set: {
      totalUsers,
      totalCasts,
      totalCreators,
      totalCollections,
      totalComments,
      totalLikes,
      activeUsers: weeklyActiveUsers,
      topCategories,
      createdAt: sql`CURRENT_TIMESTAMP`,
    },
  });

// Get historical data with proper date handling
const historicalStats = await db
  .select({
    date: sql<string>`to_char(${statistics.date}, 'YYYY-MM-DD')`,
    totalUsers: statistics.totalUsers,
    totalCasts: statistics.totalCasts,
    totalCreators: statistics.totalCreators,
    totalCollections: statistics.totalCollections,
    totalComments: statistics.totalComments,
    totalLikes: statistics.totalLikes,
    activeUsers: statistics.activeUsers,
  })
  .from(statistics)
  .where(sql`${statistics.date} > ${fourteenDaysAgo}::date`)
  .orderBy(statistics.date);

res.json({
  current: {
    totalUsers,
    totalCasts,
    totalCreators,
    totalCollections,
    totalComments,
    totalLikes,
    activeUsers: dailyActiveUsers,
    engagementRate,
    topCategories,
    sevenDayGrowth,
    fourteenDayGrowth,
  },
  historical: historicalStats.length > 0 ? historicalStats : [{
    date: format(today, 'yyyy-MM-dd'),
    totalUsers,
    totalCasts,
    totalCreators,
    totalCollections,
    totalComments,
    totalLikes,
    activeUsers: dailyActiveUsers,
  }],
});
} catch (error) {
  console.error("Error fetching admin statistics:", error);
  res.status(500).json({
    error: "Failed to fetch statistics",
    details: error instanceof Error ? error.message : "Unknown error"
  });
}
});

// Creek Management Routes
app.get("/api/admin/creeks", requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 50;
    const search = (req.query.search as string) || '';
    const offset = (page - 1) * perPage;

    const searchCondition = search ?
      or(
        sql`LOWER(${creeks.name}) LIKE ${'%' + search.toLowerCase() + '%'}`,
        sql`${creeks.usgsId} LIKE ${'%' + search + '%'}`
      ) :
      sql`1=1`;

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(creeks)
      .where(searchCondition);

    const paginatedCreeks = await db.query.creeks.findMany({
      where: searchCondition,
      with: {
        county: true,
      },
      orderBy: (creeks, { desc }) => [desc(creeks.createdAt)],
      limit: perPage,
      offset: offset
    });

    res.json({
      creeks: paginatedCreeks,
      total: Number(count),
      currentPage: page,
      totalPages: Math.ceil(Number(count) / perPage)
    });
  } catch (error) {
    console.error("Error fetching creeks:", error);
    res.status(500).send("Internal server error");
  }
});

app.post("/api/admin/creeks", requireAdmin, async (req, res) => {
  try {
    const { usgsUrl } = req.body;
    const usgsId = usgsUrl.match(/monitoring-location\/(\d+)/)?.[1];

    if (!usgsId) {
      return res.status(400).send("Invalid USGS URL");
    }

    // Fetch USGS data
    const usgsResponse = await fetch(`https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00065,00060`);
    const usgsData = await usgsResponse.json();

    const timeSeries = usgsData.value.timeSeries;
    const siteInfo = timeSeries[0]?.sourceInfo;

    if (!siteInfo) {
      return res.status(404).send("USGS site data not found");
    }

    // Extract values
    const gaugeHeight = timeSeries.find(ts => ts.variable.variableCode[0].value === "00065")
      ?.values[0]?.value[0]?.value;
    const discharge = timeSeries.find(ts => ts.variable.variableCode[0].value === "00060")
      ?.values[0]?.value[0]?.value;

    // Debug information
    const debugInfo = {
      usgsId,
      siteName: siteInfo.siteName,
      countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
      timestamp: new Date(),
      gaugeHeight,
      discharge,
      coordinates: {
        latitude: siteInfo.geoLocation.geogLocation.latitude,
        longitude: siteInfo.geoLocation.geogLocation.longitude
      },
      rawTimeSeries: timeSeries,
    };

    console.log('USGS Debug Data:', JSON.stringify(debugInfo, null, 2));

    const [creek] = await db
      .insert(creeks)
      .values({
        usgsId,
        name: siteInfo.siteName,
        countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
        lastReadTime: new Date(),
        lastReadHeight: gaugeHeight,
        lastReadDischarge: discharge,
        latitude: siteInfo.geoLocation.geogLocation.latitude,
        longitude: siteInfo.geoLocation.geogLocation.longitude,
        active: true,
      })
      .returning();

    res.json({ creek, debug: debugInfo });
  } catch (error) {
    console.error("Error creating creek:", error);
    res.status(500).send("Failed to create creek");
  }
});

app.put("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    if (isNaN(creekId)) {
      return res.status(400).send("Invalid creek ID");
    }

    const [updatedCreek] = await db
      .update(creeks)
      .set({
        ...req.body,
        countyId: req.body.countyId ? parseInt(req.body.countyId) : null,
        lastUpdated: new Date(),
      })
      .where(eq(creeks.id, creekId))
      .returning();

    if (!updatedCreek) {
      return res.status(404).send("Creek not found");
    }

    res.json(updatedCreek);
  } catch (error) {
    console.error("Error updating creek:", error);
    res.status(500).send("Failed to update creek");
  }
});

app.delete("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    if (isNaN(creekId)) {
      return res.status(400).send("Invalid creek ID");
    }

    await db.delete(creeks).where(eq(creeks.id, creekId));
    res.json({ message: "Creek deleted successfully" });
  } catch (error) {
    console.error("Error deleting creek:", error);
    res.status(500).send("Failed to delete creek");
  }
});

// Add this route to fetch counties for the dropdown
app.get("/api/counties", async (_req, res) => {
  try {
    const allCounties = await db.query.counties.findMany({
      orderBy: (counties, { asc }) => [
        asc(counties.stateName),
        asc(counties.countyName)
      ],
    });
    res.json(allCounties);
  } catch (error) {
    console.error("Error fetching counties:", error);
    res.status(500).send("Internal server error");
  }
});

async function fetchYouTubeMetadata(videoId: string) {
  const API_KEY = process.env.YOUTUBE_API_KEY;
  const response = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${API_KEY}`,
  );

  if (!response.ok) throw new Error("Failed to fetch YouTube data");

  const data = await response.json();
  if (!data.items?.[0]) throw new Error("Video not found");

  const snippet = data.items[0].snippet;
  return {
    title: snippet.title,
    description: snippet.description,
    thumbnailUrl:
      snippet.thumbnails.high?.url || snippet.thumbnails.default?.url,
  };
}

async function fetchTikTokMetadata(videoId: string) {
  try {
    // Fetch the TikTok video page
    const response = await fetch(
      `https://www.tiktok.com/oembed?url=https://www.tiktok.com/video/${videoId}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
      },
    );

    if (!response.ok) throw new Error("Failed to fetch TikTok data");

    const data = await response.json();
    return {
      title: data.title || "TikTok Video",
      description: data.author_name ? `Video by ${data.author_name}` : "",
      thumbnailUrl:
        data.thumbnail_url ||
        `https://www.tiktok.com/api/img/?itemId=${videoId}`,
    };
  } catch (error) {
    console.error("Error fetching TikTok metadata:", error);
    // Fallback to basic metadata if scraping fails
    return {
      title: "TikTok Video",
      description: "Video from TikTok",
      thumbnailUrl: `https://www.tiktok.com/api/img/?itemId=${videoId}`,
    };
  }
}
// Update the bulk import endpoint with better session handling and debugging
app.post("/api/admin/creeks/bulk", requireAdmin, async (req, res) => {
  console.log("Bulk import request received with body:", req.body);

  try {
    const { sites } = req.body;

    if (!Array.isArray(sites)) {
      return res.status(400).json({
        error: "Invalid request format. Expected array of site IDs",
        received: sites
      });
    }

    console.log(`Starting import of ${sites.length} creeks:`, sites);

    const results = {
      success: [],
      failed: []
    };

    for (const siteId of sites) {
      try {
        console.log(`Processing site ${siteId}...`);

        // Check if creek already exists
        const [existingCreek] = await db
          .select()
          .from(creeks)
          .where(eq(creeks.usgsId, siteId))
          .limit(1);

        if (existingCreek) {
          console.log(`Creek ${siteId} already exists, skipping...`);
          results.failed.push({
            siteId,
            error: "Creek already exists"
          });
          continue;
        }

        // Fetch site info from USGS
        console.log(`Fetching USGS data for site ${siteId}...`);
        const response = await fetch(
          `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${siteId}&parameterCd=00065,00060`
        );

        if (!response.ok) {
          throw new Error(`USGS API error: ${response.statusText}`);
        }

        const data = await response.json();
        const timeSeries = data.value.timeSeries;

        if (!timeSeries || timeSeries.length === 0) {
          throw new Error("No data available for site");
        }

        const siteInfo = timeSeries[0].sourceInfo;
        console.log(`Got USGS data for ${siteId}:`, siteInfo.siteName);

        // Create creek record
        const [creek] = await db.insert(creeks).values({
          usgsId: siteId,
          name: siteInfo.siteName,
          description: `USGS monitoring location ${siteId}`,
          latitude: String(siteInfo.geoLocation.geogLocation.latitude),
          longitude: String(siteInfo.geoLocation.geogLocation.longitude),
          lastUpdated: new Date(),
          metadata: data,
          active: true
        }).returning();

        console.log(`Successfully imported creek ${siteId}: ${creek.name}`);
        results.success.push({
          siteId,
          creekId: creek.id,
          name: creek.name
        });

      } catch (error) {
        console.error(`Error importing site ${siteId}:`, error);
        results.failed.push({
          siteId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    console.log("Import complete. Results:", results);
    res.json(results);

  } catch (error) {
    console.error("Bulk import error:", error);
    res.status(500).json({
      error: "Failed to process bulk import",
      details: error instanceof Error ? error.message : String(error)
    });
  }
});
// Admin Dashboard Statistics Routes
app.get("/api/admin/statistics/current", requireAdmin, async (_req, res) => {
  try {
    const today = startOfDay(new Date());
    const sevenDaysAgo = startOfDay(subDays(today, 7));
    const fourteenDaysAgo = startOfDay(subDays(today, 14));

    // Get current counts with proper COALESCE
    const [{ count: totalUsers }] = await db
      .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
      .from(users);

    const [{ count: totalCasts }] = await db
      .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
      .from(casts);

    const [{ count: totalCreators }] = await db
      .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
      .from(creators);

    const [{ count: totalCollections }] = await db
      .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
      .from(collections);

    const [{ count: totalComments }] = await db
      .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
      .from(comments);

    // Get total likes with proper COALESCE
    const [{ sum: totalLikes }] = await db
      .select({
        sum: sql<number>`COALESCE(sum(COALESCE(${casts.likes}, 0)), 0)::integer`
      })
      .from(casts);

    // Get daily active users (last 24 hours)
    const [{ count: dailyActiveUsers }] = await db
      .select({
        count: sql<number>`COALESCE(count(DISTINCT user_id)::integer, 0)`
      })
      .from(sql`(
        SELECT user_id FROM ${comments} 
        WHERE created_at >= now() - INTERVAL '24 hours'
        UNION
        SELECT user_id FROM ${casts} 
        WHERE created_at >= now() - INTERVAL '24 hours'
      ) as daily_active`);

    // Get weekly active users (last 7 days)
    const [{ count: weeklyActiveUsers }] = await db
      .select({
        count: sql<number>`COALESCE(count(DISTINCT user_id)::integer, 0)`
      })
      .from(sql`(
        SELECT user_id FROM ${comments} 
        WHERE created_at >= now() - INTERVAL '7 days'
        UNION
        SELECT user_id FROM ${casts} 
        WHERE created_at >= now() - INTERVAL '7 days'
      ) as weekly_active`);

    // Calculate engagement rate based on daily active users
    const engagementRate = totalUsers > 0 
      ? ((dailyActiveUsers / totalUsers) * 100).toFixed(1) 
      : "0.0";

    // Get counts for items created in the last 7 days
    const [sevenDayStats] = await db
      .select({
        users: sql<number>`count(DISTINCT CASE WHEN created_at >= ${sevenDaysAgo}::timestamp THEN id END)::integer`,
        casts: sql<number>`count(DISTINCT CASE WHEN created_at >= ${sevenDaysAgo}::timestamp THEN id END)::integer`,
        creators: sql<number>`count(DISTINCT CASE WHEN created_at >= ${sevenDaysAgo}::timestamp THEN id END)::integer`
      })
      .from(sql`(
        SELECT id, created_at FROM ${users}
        UNION ALL
        SELECT id, created_at FROM ${casts}
        UNION ALL 
        SELECT id, created_at FROM ${creators}
      ) as combined`);

    // Get counts for items created in the last 14 days
    const [fourteenDayStats] = await db
      .select({
        users: sql<number>`count(DISTINCT CASE WHEN created_at >= ${fourteenDaysAgo}::timestamp THEN id END)::integer`,
        casts: sql<number>`count(DISTINCT CASE WHEN created_at >= ${fourteenDaysAgo}::timestamp THEN id END)::integer`,
        creators: sql<number>`count(DISTINCT CASE WHEN created_at >= ${fourteenDaysAgo}::timestamp THEN id END)::integer`
      })
      .from(sql`(
        SELECT id, created_at FROM ${users}
        UNION ALL
        SELECT id, created_at FROM ${casts}
        UNION ALL 
        SELECT id, created_at FROM ${creators}
      ) as combined`);

    // Get top categories with proper null handling
    const topCategoriesResult = await db
      .select({
        name: sql<string>`COALESCE(${categories.name}, 'Uncategorized')`,
        count: sql<number>`count(*)::integer`
      })
      .from(casts)
      .leftJoin(categories, eq(casts.categoryId, categories.id))
      .groupBy(categories.name)
      .orderBy(sql`count(*) desc`)
      .limit(5);

    const topCategories = topCategoriesResult.reduce((acc, { name, count }) => {
      acc[name] = count;
      return acc;
    }, {} as Record<string, number>);

    // Store current statistics
    await db
      .insert(statistics)
      .values({
        date: sql`${today}::date`,
        totalUsers,
        totalCasts,
        totalCreators,
        totalCollections,
        totalComments,
        totalLikes,
        activeUsers: weeklyActiveUsers,
        topCategories,
      })
      .onConflictDoUpdate({
        target: [statistics.date],
        set: {
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
          totalComments,
          totalLikes,
          activeUsers: weeklyActiveUsers,
          topCategories,
          createdAt: sql`CURRENT_TIMESTAMP`,
        },
      });

    // Get historical data for charts
    const historicalStats = await db
      .select({
        date: sql<string>`to_char(${statistics.date}, 'YYYY-MM-DD')`,
        totalUsers: statistics.totalUsers,
        totalCasts: statistics.totalCasts,
        totalCreators: statistics.totalCreators,
        totalCollections: statistics.totalCollections,
        totalComments: statistics.totalComments,
        totalLikes: statistics.totalLikes,
        activeUsers: statistics.activeUsers,
      })
      .from(statistics)
      .where(sql`${statistics.date} > ${fourteenDaysAgo}::date`)
      .orderBy(statistics.date);

    res.json({
      current: {
        totalUsers,
        totalCasts,
        totalCreators,
        totalCollections,
        totalComments,
        totalLikes,
        activeUsers: dailyActiveUsers,
        engagementRate,
        topCategories,
        sevenDayGrowth: sevenDayStats,
        fourteenDayGrowth: fourteenDayStats,
      },
      historical: historicalStats.length > 0 ? historicalStats : [{
        date: format(today, 'yyyy-MM-dd'),
        totalUsers,
        totalCasts,
        totalCreators,
        totalCollections,
        totalComments,
        totalLikes,
        activeUsers: dailyActiveUsers,
      }],
    });
  } catch (error) {
    console.error("Error fetching admin statistics:", error);
    res.status(500).json({
      error: "Failed to fetch statistics",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Creek Management Routes
app.get("/api/admin/creeks", requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 50;
    const search = (req.query.search as string) || '';
    const offset = (page - 1) * perPage;

    const searchCondition = search ?
      or(
        sql`LOWER(${creeks.name}) LIKE ${'%' + search.toLowerCase() + '%'}`,
        sql`${creeks.usgsId} LIKE ${'%' + search + '%'}`
      ) :
      sql`1=1`;

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(creeks)
      .where(searchCondition);

    const paginatedCreeks = await db.query.creeks.findMany({
      where: searchCondition,
      with: {
        county: true,
      },
      orderBy: (creeks, { desc }) => [desc(creeks.createdAt)],
      limit: perPage,
      offset: offset
    });

    res.json({
      creeks: paginatedCreeks,
      total: Number(count),
      currentPage: page,
      totalPages: Math.ceil(Number(count) / perPage)
    });
  } catch (error) {
    console.error("Error fetching creeks:", error);
    res.status(500).send("Internal server error");
  }
});

app.post("/api/admin/creeks", requireAdmin, async (req, res) => {
  try {
    const { usgsUrl } = req.body;
    const usgsId = usgsUrl.match(/monitoring-location\/(\d+)/)?.[1];

    if (!usgsId) {
      return res.status(400).send("Invalid USGS URL");
    }

    // Fetch USGS data
    const usgsResponse = await fetch(`https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00065,00060`);
    const usgsData = await usgsResponse.json();

    const timeSeries = usgsData.value.timeSeries;
    const siteInfo = timeSeries[0]?.sourceInfo;

    if (!siteInfo) {
      return res.status(404).send("USGS site data not found");
    }

    // Extract values
    const gaugeHeight = timeSeries.find(ts => ts.variable.variableCode[0].value === "00065")
      ?.values[0]?.value[0]?.value;
    const discharge = timeSeries.find(ts => ts.variable.variableCode[0].value === "00060")
      ?.values[0]?.value[0]?.value;

    // Debug information
    const debugInfo = {
      usgsId,
      siteName: siteInfo.siteName,
      countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
      timestamp: new Date(),
      gaugeHeight,
      discharge,
      coordinates: {
        latitude: siteInfo.geoLocation.geogLocation.latitude,
        longitude: siteInfo.geoLocation.geogLocation.longitude
      },
      rawTimeSeries: timeSeries,
    };

    console.log('USGS Debug Data:', JSON.stringify(debugInfo, null, 2));

    const [creek] = await db
      .insert(creeks)
      .values({
        usgsId,
        name: siteInfo.siteName,
        countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
        lastReadTime: new Date(),
        lastReadHeight: gaugeHeight,
        lastReadDischarge: discharge,
        latitude: siteInfo.geoLocation.geogLocation.latitude,
        longitude: siteInfo.geoLocation.geogLocation.longitude,
        active: true,
      })
      .returning();

    res.json({ creek, debug: debugInfo });
  } catch (error) {
    console.error("Error creating creek:", error);
    res.status(500).send("Failed to create creek");
  }
});

app.put("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    if (isNaN(creekId)) {
      return res.status(400).send("Invalid creek ID");
    }

    const [updatedCreek] = await db
      .update(creeks)
      .set({
        ...req.body,
        countyId: req.body.countyId ? parseInt(req.body.countyId) : null,
        lastUpdated: new Date(),
      })
      .where(eq(creeks.id, creekId))
      .returning();

    if (!updatedCreek) {
      return res.status(404).send("Creek not found");
    }

    res.json(updatedCreek);
  } catch (error) {
    console.error("Error updating creek:", error);
    res.status(500).send("Failed to update creek");
  }
});

app.delete("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    if (isNaN(creekId)) {
      return res.status(400).send("Invalid creek ID");
    }

    await db.delete(creeks).where(eq(creeks.id, creekId));
    res.json({ message: "Creek deleted successfully" });
  } catch (error) {
    console.error("Error deleting creek:", error);
    res.status(500).send("Failed to delete creek");
  }
});

// Add this route to fetch counties for the dropdown
app.get("/api/counties", async (_req, res) => {
  try {
    const allCounties = await db.query.counties.findMany({
      orderBy: (counties, { asc }) => [
        asc(counties.stateName),
        asc(counties.countyName)
      ],
    });
    res.json(allCounties);
  } catch (error) {
    console.error("Error fetching counties:", error);
    res.status(500).send("Internal server error");
  }
});

async function fetchYouTubeMetadata(videoId: string) {
  const API_KEY = process.env.YOUTUBE_API_KEY;
  const response = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${API_KEY}`,
  );

  if (!response.ok) throw new Error("Failed to fetch YouTube data");

  const data = await response.json();
  if (!data.items?.[0]) throw new Error("Video not found");

  const snippet = data.items[0].snippet;
  return {
    title: snippet.title,
    description: snippet.description,
    thumbnailUrl:
      snippet.thumbnails.high?.url || snippet.thumbnails.default?.url,
  };
}

async function fetchTikTokMetadata(videoId: string) {
  try {
    // Fetch the TikTok video page
    const response = await fetch(
      `https://www.tiktok.com/oembed?url=https://www.tiktok.com/video/${videoId}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
      },
    );

    if (!response.ok) throw new Error("Failed to fetch TikTok data");

    const data = await response.json();
    return {
      title: data.title || "TikTok Video",
      description: data.author_name ? `Video by ${data.author_name}` : "",
      thumbnailUrl:
        data.thumbnail_url ||
        `https://www.tiktok.com/api/img/?itemId=${videoId}`,
    };
  } catch (error) {
    console.error("Error fetching TikTok metadata:", error);
    // Fallback to basic metadata if scraping fails
    return {
      title: "TikTok Video",
      description: "Video from TikTok",
      thumbnailUrl: `https://www.tiktok.com/api/img/?itemId=${videoId}`,
    };
  }
}
// Update the bulk import endpoint with better session handling and debugging
app.post("/api/admin/creeks/bulk", requireAdmin, async (req, res) => {
  console.log("Bulk import request received with body:", req.body);

  try {
    const { sites } = req.body;

    if (!Array.isArray(sites)) {
      return res.status(400).json({
        error: "Invalid request format. Expected array of site IDs",
        received: sites
      });
    }

    console.log(`Starting import of ${sites.length} creeks:`, sites);

    const results = {
      success: [],
      failed: []
    };

    for (const siteId of sites) {
      try {
        console.log(`Processing site ${siteId}...`);

        // Check if creek already exists
        const [existingCreek] = await db
          .select()
          .from(creeks)
          .where(eq(creeks.usgsId, siteId))
          .limit(1);

        if (existingCreek) {
          console.log(`Creek ${siteId} already exists, skipping...`);
          results.failed.push({
            siteId,
            error: "Creek already exists"
          });
          continue;
        }

        // Fetch site info from USGS
        console.log(`Fetching USGS data for site ${siteId}...`);
        const response = await fetch(
          `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${siteId}&parameterCd=00065,00060`
        );

        if (!response.ok) {
          throw new Error(`USGS API error: ${response.statusText}`);
        }

        const data = await response.json();
        const timeSeries = data.value.timeSeries;

        if (!timeSeries || timeSeries.length === 0) {
          throw new Error("No data available for site");
        }

        const siteInfo = timeSeries[0].sourceInfo;
        console.log(`Got USGS data for ${siteId}:`, siteInfo.siteName);

        // Create creek record
        const [creek] = await db.insert(creeks).values({
          usgsId: siteId,
          name: siteInfo.siteName,
          description: `USGS monitoring location ${siteId}`,
          latitude: String(siteInfo.geoLocation.geogLocation.latitude),
          longitude: String(siteInfo.geoLocation.geogLocation.longitude),
          lastUpdated: new Date(),
          metadata: data,
          active: true
        }).returning();

        console.log(`Successfully imported creek ${siteId}: ${creek.name}`);
        results.success.push({
          siteId,
          creekId: creek.id,
          name: creek.name
        });

      } catch (error) {
        console.error(`Error importing site ${siteId}:`, error);
        results.failed.push({
          siteId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    console.log("Import complete. Results:", results);
    res.json(results);

  } catch (error) {
    console.error("Bulk import error:", error);
    res.status(500).json({
      error: "Failed to process bulk import",
      details: error instanceof Error ? error.message : String(error)
    });
  }
});
export default (app: Express) => {
}