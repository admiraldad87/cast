import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

/**
 * Bot Detection and Rate Limiting Middleware
 * Safely allows ChatGPT and other legitimate bots while preventing abuse
 */

// Known legitimate bot user agents
const LEGITIMATE_BOTS = [
  'ChatGPT-User',
  'GPTBot',
  'OpenAI',
  'ChatGPT',
  'GPT-4',
  'GPT-3.5',
  'ClaudeBot',
  'Claude-',
  'Anthropic',
  'Googlebot',
  'Bingbot',
  'facebookexternalhit',
  'Twitterbot',
  'LinkedInBot',
  'WhatsApp',
  'Applebot',
  'DuckDuckBot',
];

// Suspicious bot patterns that might be scrapers
const SUSPICIOUS_PATTERNS = [
  'curl',
  'python',
  'headless',
  'scrapy',
  'spider',
  'crawler',
  'bot',
  'automation',
  'selenium',
  'phantomjs',
  'nightmare'
];

/**
 * Detect if request is from a legitimate bot
 * Simple check: if User-Agent contains "curl" or "headless" or "openai" - Allow
 */
export function isLegitimateBot(userAgent: string): boolean {
  if (!userAgent) return false;
  
  const ua = userAgent.toLowerCase();
  // Simple rule: Allow if contains curl, headless, or openai
  return ua.includes('curl') || ua.includes('headless') || ua.includes('openai');
}

/**
 * Detect if request is from a suspicious bot/scraper  
 * For now, we're allowing curl, headless, and openai - so this returns false
 */
export function isSuspiciousBot(userAgent: string): boolean {
  // With the new simple logic, we're not treating any bots as suspicious
  // All allowed patterns are handled by isLegitimateBot
  return false;
}

/**
 * Rate limiter for legitimate bots (very permissive)
 */
export const legitimateBotRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Allow 500 requests per 15 minutes for legitimate bots
  message: {
    error: 'Rate limit exceeded for bot traffic',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Very permissive rate limiter for API endpoints
 */
export const apiPermissiveRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Allow 1000 requests per 15 minutes for API access
  message: {
    error: 'API rate limit exceeded for bot traffic',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for suspicious bots (more restrictive)
 */
export const suspiciousBotRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // Allow only 50 requests per 15 minutes for suspicious bots
  message: {
    error: 'Rate limit exceeded for automated traffic',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for regular users
 */
export const regularUserRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Allow 1000 requests per 15 minutes for regular users
  message: {
    error: 'Rate limit exceeded',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Smart bot detection middleware
 * Applies appropriate rate limiting based on user agent analysis
 */
export const botDetectionMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    // In non-production environments, disable rate limiting to avoid blocking local/dev usage
    if (process.env.NODE_ENV !== 'production') {
      return next();
    }

    const userAgent = req.get('User-Agent') || '';
    
    // Add bot detection info to request for logging
    (req as any).botInfo = {
      userAgent,
      isLegitimateBot: isLegitimateBot(userAgent),
      isSuspiciousBot: isSuspiciousBot(userAgent),
      isRegularUser: !isLegitimateBot(userAgent) && !isSuspiciousBot(userAgent)
    };

    // Apply appropriate rate limiting with error handling
    if (isLegitimateBot(userAgent)) {
      console.log(`✅ Legitimate bot detected: ${userAgent.substring(0, 100)}...`);
      legitimateBotRateLimit(req, res, (err) => {
        if (err) {
          console.error('Rate limit error for legitimate bot:', err);
          // Continue without rate limiting on error
          next();
        } else {
          next();
        }
      });
    } else if (isSuspiciousBot(userAgent)) {
      console.log(`⚠️  Suspicious bot detected: ${userAgent.substring(0, 100)}...`);
      suspiciousBotRateLimit(req, res, (err) => {
        if (err) {
          console.error('Rate limit error for suspicious bot:', err);
          // Continue without rate limiting on error
          next();
        } else {
          next();
        }
      });
    } else {
      // Regular user - apply standard rate limiting
      regularUserRateLimit(req, res, (err) => {
        if (err) {
          console.error('Rate limit error for regular user:', err);
          // Continue without rate limiting on error
          next();
        } else {
          next();
        }
      });
    }
  } catch (error) {
    console.error('Bot detection middleware error:', error);
    // Continue without bot detection on error
    next();
  }
};

/**
 * Specific middleware for API endpoints that should be bot-friendly
 * More permissive for legitimate bots accessing public content
 */
export const apiEndpointBotMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    // In non-production environments, disable rate limiting to avoid blocking local/dev usage
    if (process.env.NODE_ENV !== 'production') {
      return next();
    }

    const userAgent = req.get('User-Agent') || '';
    
    // Add bot detection info to request for logging
    (req as any).botInfo = {
      userAgent,
      isLegitimateBot: isLegitimateBot(userAgent),
      isSuspiciousBot: isSuspiciousBot(userAgent),
      isRegularUser: !isLegitimateBot(userAgent) && !isSuspiciousBot(userAgent)
    };
    
    if (isLegitimateBot(userAgent)) {
      console.log(`✅ Legitimate bot accessing API: ${userAgent.substring(0, 100)}...`);
      
      // Very permissive for legitimate bots on API endpoints
      const permissiveRateLimit = rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 500, // Allow 500 requests per 15 minutes
        message: {
          error: 'API rate limit exceeded for bot traffic',
          retryAfter: '15 minutes'
        },
        standardHeaders: true,
        legacyHeaders: false,
      });
      permissiveRateLimit(req, res, (err) => {
        if (err) {
          console.error('API rate limit error for legitimate bot:', err);
          next();
        } else {
          next();
        }
      });
    } else if (isSuspiciousBot(userAgent)) {
      console.log(`⚠️  Suspicious bot accessing API: ${userAgent.substring(0, 100)}...`);
      suspiciousBotRateLimit(req, res, (err) => {
        if (err) {
          console.error('API rate limit error for suspicious bot:', err);
          next();
        } else {
          next();
        }
      });
    } else {
      // Regular user - apply standard rate limiting
      regularUserRateLimit(req, res, (err) => {
        if (err) {
          console.error('API rate limit error for regular user:', err);
          next();
        } else {
          next();
        }
      });
    }
  } catch (error) {
    console.error('API bot detection middleware error:', error);
    // Continue without bot detection on error
    next();
  }
};