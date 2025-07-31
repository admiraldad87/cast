# OurCasts Platform

## Overview

OurCasts is a comprehensive fishing platform that integrates social features, real-time creek monitoring, lure tracking, and content management for fishing creators. Its primary purpose is to enable users to share fishing experiences ("casts"), monitor water conditions, manage gear, and engage with a community of fishing enthusiasts, aiming to become a central hub for the fishing community with strong market potential.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS with custom themes
- **UI Components**: Radix UI
- **State Management**: TanStack React Query
- **Routing**: React Router
- **Design Principles**: Glass morphism effects, responsive animations with Framer Motion, professional orange fish logo integration, optimized mobile UI with left-aligned logo and streamlined header, dynamic weather display, unified CastCard components for consistent content presentation, modal-based community features for cleaner UI.

### Backend
- **Runtime**: Node.js 20 (ES modules)
- **Framework**: Express.js (REST API)
- **Language**: TypeScript
- **Authentication**: Unified JWT-based system supporting TikTok, Google, and Facebook OAuth with two-step social account linking and account creation flows. Eliminates session middleware and relies on localStorage tokens.
- **API Structure**: RESTful endpoints with comprehensive admin management and robust error handling, including proper 404 responses for non-existent resources.

### Database
- **Primary Database**: PostgreSQL with Drizzle ORM
- **Schema Management**: Drizzle Kit
- **Connection**: Neon serverless PostgreSQL
- **Data Models**: Users, creators, casts, creeks, lures, collections, and CMS content. Creek data is split into state-based files for memory optimization.

### Key Features & Technical Implementations
- **User Management**: Multi-tier system (users, creators, admins) with social authentication and creator verification.
- **Content Management**: Cast creation, collections, comment system, virtual currency (Bass Coins), awards, and achievements.
- **Creek Monitoring**: Integration with USGS for real-time water data, sophisticated fishability calculations with baseline data, depth trend analysis, and comprehensive weather forecasts from National Weather Service (3-day hourly, alerts with 30-mile radius filtering, automated monitoring). Creek data is optimized for real-time consistency and user safety with no-cache headers.
- **Lure Price Tracking**: Multi-source price monitoring, history, and affiliate integration.
- **CMS and Blog**: Dynamic page creation, blog management, FAQ system, and menu management.
- **Forum System**: Complete forum functionality with categories, topics, and individual post viewing.
- **Push Notifications**: Comprehensive system with automatic login prompts, service worker registration, and weather alert integration.
- **Redirect Management**: Comprehensive 301/302 redirect system with admin interface and tracking.
- **Admin System**: Comprehensive admin dashboard with user, content, and system management, including a reorganized and manageable admin menu.

## External Dependencies

- **Authentication Services**:
    - TikTok OAuth (API v2)
    - Google OAuth
    - Facebook OAuth
- **Data Sources**:
    - USGS Water Services (real-time creek and river data)
    - National Weather Service API (weather forecasts and alerts)
- **Communication & Payments**:
    - SendGrid (email notifications)
    - Stripe (payment processing)
    - PayPal (alternative payments)
- **AI**:
    - Anthropic Claude (AI-powered content analysis and testing)
- **Other**:
    - Image Services (lure image sourcing)
```