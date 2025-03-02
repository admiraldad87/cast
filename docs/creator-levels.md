# Creator Levels Documentation

## Overview

The creator level system in OurCasts provides a structured progression path for content creators, rewarding consistent, high-quality content creation and community engagement. Each level unlocks new features, perks, and visibility opportunities.

## Level Structure

| Level | Name | Requirements | Perks |
|-------|------|--------------|-------|
| 1 | Newcomer | New account with creator profile | Basic creator profile, ability to post casts |
| 2 | Regular | 5+ casts, 50+ total likes | Featured in "Rising Creators" section, custom profile badge |
| 3 | Established | 15+ casts, 200+ total likes, 10+ followers | Priority placement in search results, ability to create collections |
| 4 | Featured | 30+ casts, 500+ total likes, 25+ followers, 75+ quality score | "Featured Creator" homepage placement, early access to new features |
| 5 | Partner | 50+ casts, 1000+ total likes, 50+ followers, 85+ quality score | Revenue sharing opportunities, custom URL, special creator tools |

## Quality Score Calculation

The quality score is calculated based on several factors:

- Content consistency (regular posting schedule)
- Engagement rate (likes, comments, and shares per view)
- Completion rate (how many viewers watch casts to completion)
- Comment quality and interaction
- Community feedback scores

See [activity-formula.md](./activity-formula.md) for detailed calculation methods.

## Level Progression

1. Creators automatically progress through levels as they meet the requirements
2. Once a level is achieved, creators will not drop below that level for 30 days, even if metrics temporarily decline
3. After the 30-day protection period, creators may be downgraded if they no longer meet requirements

## Adding New Levels

The system is designed to be extensible. To add new creator levels:

1. Administrators can define new levels in the system settings
2. Required fields:
   - Level number (sequential)
   - Level name
   - Requirements (quantitative metrics)
   - Perks (system features to unlock)
   - Badge image (optional)

3. Implementation steps:
   ```sql
   INSERT INTO creator_levels (
     level_number, 
     name, 
     required_casts, 
     required_likes, 
     required_followers, 
     required_quality_score, 
     perks,
     badge_url
   ) VALUES (
     6, 
     'Elite Creator', 
     100, 
     5000, 
     200, 
     90, 
     '{"custom_branding": true, "analytics_access": true, "monetization": true}',
     '/assets/badges/elite.svg'
   );
   ```

## Level Benefits Detail

### Newcomer (Level 1)
- Basic creator profile customization
- Ability to post up to 5 casts per week
- Standard discoverability in search results

### Regular (Level 2)
- "Rising Creator" badge and section placement
- Increased post limit (10 casts per week)
- Ability to use advanced tags for better discoverability
- Basic analytics access

### Established (Level 3)
- Priority placement in search results
- Collection creation and management
- Content scheduling features
- Enhanced analytics dashboard
- Custom profile themes

### Featured (Level 4)
- Featured placement on homepage rotation
- Early access to new platform features
- Creator spotlight opportunities
- Enhanced customization options
- Advanced analytics with viewer demographics

### Partner (Level 5)
- Revenue sharing opportunities
- Custom profile URL
- Direct contact with platform support team
- Enhanced creator tools (editing, effects, etc.)
- Participation in exclusive creator events
- Ability to offer premium/exclusive content

## Administration

Administrators can:
- Manually adjust creator levels for special cases
- Create new level tiers
- Modify requirements for existing levels
- Award special badges/achievements
- Grant temporary level boosts for promotions

## Future Enhancements

Planned enhancements to the level system include:
- Specialization paths (different tracks for different content types)
- Seasonal/temporary level boosts during promotional events
- Creator collaborations with level-based incentives
- Achievement system that works alongside the level system