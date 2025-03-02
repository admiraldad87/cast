# Activity Formula Documentation

## Overview

The activity formula is a key component of the OurCasts platform, providing a systematic approach to evaluate creator engagement, content quality, and overall performance. This document explains how we calculate various metrics that influence creator levels, content recommendations, and rewards.

## Core Metrics

### Content Quality Score

The Content Quality Score (CQS) is the primary metric used to evaluate a creator's content and ranges from 0-100. It is calculated as a weighted average of multiple factors:

```
ContentQualityScore = (0.30 * ConsistencyScore) + 
                      (0.25 * EngagementRate) + 
                      (0.20 * ClickThroughRate) + 
                      (0.15 * CreatorActivityScore) + 
                      (0.10 * InternalRating)
```

#### Consistency Score (30%)

Measures how regularly a creator posts content. Value ranges from 0-100.

```
ConsistencyScore = calculateConsistencyScore(casts)

function calculateConsistencyScore(casts) {
  // Sort casts by createdAt date
  const sortedCasts = [...casts].sort((a, b) => 
    new Date(a.createdAt) - new Date(b.createdAt)
  );
  
  // Calculate average days between posts
  let totalGaps = 0;
  let gapCount = 0;
  
  for (let i = 1; i < sortedCasts.length; i++) {
    const daysBetween = differenceInDays(
      new Date(sortedCasts[i].createdAt),
      new Date(sortedCasts[i-1].createdAt)
    );
    totalGaps += daysBetween;
    gapCount++;
  }
  
  if (gapCount === 0) return 50; // Default for new creators
  
  const avgGap = totalGaps / gapCount;
  
  // Score calculation (lower gap = higher score)
  // Ideal posting frequency is 2-3 days
  if (avgGap <= 2) return 100;
  if (avgGap <= 4) return 90;
  if (avgGap <= 7) return 80;
  if (avgGap <= 10) return 70;
  if (avgGap <= 14) return 60;
  if (avgGap <= 21) return 50;
  if (avgGap <= 30) return 40;
  if (avgGap <= 45) return 30;
  if (avgGap <= 60) return 20;
  
  return 10; // Very infrequent posting
}
```

#### Engagement Rate (25%)

Measures viewer interaction with content. Value ranges from 0-100.

```
EngagementRate = getEngagementRate(likes, views, comments)

function getEngagementRate(likes, views, comments) {
  if (views === 0) return 0;
  
  // Calculate engagement percentage
  const engagementPercentage = ((likes + (comments * 3)) / views) * 100;
  
  // Cap it at 100
  return Math.min(engagementPercentage, 100);
}
```

#### Click-Through Rate (20%)

Measures the percentage of viewers who click through to watch the external content. Value ranges from 0-100.

```
ClickThroughRate = (clickThroughs / views) * 100
```

#### Creator Activity Score (15%)

Measures how active the creator is on the platform beyond posting content. Value ranges from 0-100.

```
CreatorActivityScore = (
  (commentsOnOtherContent * 2) + 
  (loginsLastMonth * 5) + 
  (profileUpdates * 5) + 
  (responsesToComments * 3)
) / maxPossibleScore * 100
```

#### Internal Rating (10%)

Platform-assigned rating based on content review, community feedback, and reports. Value ranges from 0-100.

```
InternalRating = (
  (adminRating || 70) + 
  (reportWeight) + 
  (featureBonuses)
) / maxPossibleScore * 100

function calculateInternalRating({
  adminRating = null,
  reportCount = 0,
  featured = false,
  categoryFeatured = false,
}) {
  // Start with a default rating if no admin rating
  let baseRating = adminRating || 70;
  
  // Deduct points for reports (up to -30 points)
  const reportPenalty = Math.min(reportCount * 5, 30);
  baseRating -= reportPenalty;
  
  // Add bonuses for featured content
  if (featured) baseRating += 15;
  if (categoryFeatured) baseRating += 10;
  
  // Ensure rating stays within 0-100
  return Math.max(0, Math.min(100, baseRating));
}
```

## Activity Level Calculation

The Activity Level is a simplified representation of the Content Quality Score, mapped to a 1-5 scale for user-friendly display.

```
ActivityLevel = Math.ceil(ContentQualityScore / 20)
```

## Bass Coins Reward Formula

Bass Coins rewards are calculated based on the Content Quality Score and Activity Level:

```
BaseCoinReward = (BaseAmount + (QualityBonus * ContentQualityScore)) * ActivityMultiplier

where:
- BaseAmount: Fixed amount per action (e.g., 5 coins for posting a cast)
- QualityBonus: Additional reward per quality point (e.g., 0.1 coins per quality point)
- ActivityMultiplier: Based on Activity Level (Level 1: 1.0, Level 2: 1.2, Level 3: 1.5, Level 4: 1.8, Level 5: 2.2)
```

## Leaderboard Ranking Formula

Leaderboard position is calculated using a time-decayed point system:

```
LeaderboardScore = (RecentCoins * 1.5) + (TotalCoins * 0.5) + (QualityBonus * 100)

where:
- RecentCoins: Bass Coins earned in the last 30 days
- TotalCoins: Total Bass Coins balance
- QualityBonus: ContentQualityScore / 100
```

## Implementing New Metrics

To add new metrics to the activity formula:

1. Define the metric calculation method
2. Determine the weight of the new metric in the Content Quality Score
3. Adjust weights of existing metrics to maintain a total of 100%
4. Update the database schema to store new metric values
5. Modify the calculation functions to incorporate the new metric

Example implementation:

```javascript
// Adding a new "Community Contribution" metric
ContentQualityScore = (0.25 * ConsistencyScore) + 
                      (0.20 * EngagementRate) + 
                      (0.20 * ClickThroughRate) + 
                      (0.15 * CreatorActivityScore) + 
                      (0.10 * InternalRating) +
                      (0.10 * CommunityContribution)

// Calculate Community Contribution score
function calculateCommunityContribution(userId) {
  // Logic to evaluate contributions to community discussions, 
  // helpful comments, participation in events, etc.
  return contributionScore; // 0-100 value
}
```

## Performance Considerations

- The full Content Quality Score is calculated nightly via a scheduled job
- Real-time actions use cached scores with incremental updates
- Historical data is retained for trend analysis
- All metrics are normalized to account for platform growth and changes

## Data Privacy

Activity metrics are calculated while respecting user privacy:

- Individual viewer data is anonymized
- Aggregate metrics don't expose personal viewing habits
- Creators only see their own detailed metrics
- Public-facing activity levels don't reveal sensitive performance details