/**
 * Utility for IP tracking and validation
 */
import { Request } from 'express';

/**
 * Get the client IP address from request
 * @param req Express request object
 * @returns Client IP or fallback of 127.0.0.1
 */
export function getClientIP(req: Request): string {
  // Check various headers for proxied requests
  const forwardedFor = req.headers['x-forwarded-for'];
  if (forwardedFor) {
    // If forwarded-for contains multiple IPs, get the first one (client IP)
    const ips = Array.isArray(forwardedFor) 
      ? forwardedFor[0] 
      : forwardedFor.split(',')[0].trim();
    return ips;
  }
  
  // Check other common headers
  if (req.headers['cf-connecting-ip']) { // Cloudflare
    return Array.isArray(req.headers['cf-connecting-ip'])
      ? req.headers['cf-connecting-ip'][0]
      : req.headers['cf-connecting-ip'];
  }
  
  if (req.headers['x-real-ip']) { // Nginx
    return Array.isArray(req.headers['x-real-ip'])
      ? req.headers['x-real-ip'][0]
      : req.headers['x-real-ip'];
  }
  
  // Default fallback
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

/**
 * Truncate user agent to a reasonable length
 * @param userAgent User agent string
 * @param maxLength Maximum length to keep
 * @returns Truncated user agent
 */
export function truncateUserAgent(userAgent: string | undefined, maxLength: number = 255): string | undefined {
  if (!userAgent) return undefined;
  return userAgent.length > maxLength ? userAgent.substring(0, maxLength) : userAgent;
}

/**
 * Get basic location information from IP address
 * Note: In a production app, you might want to use a GeoIP service here
 * @param ip IP address
 * @returns Basic location info
 */
export function getIPLocationInfo(ip: string): Record<string, any> {
  // Basic info for localhost
  if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
    return {
      ip,
      country: 'Local',
      region: 'Development',
      city: 'Localhost',
      timezone: 'UTC'
    };
  }
  
  // For simplicity, we're not doing actual IP lookup here
  // In production, you would use a service like ipinfo.io, MaxMind, etc.
  return {
    ip,
    timestamp: new Date().toISOString(),
    // We just return the IP; a real implementation would do a lookup here
  };
}

/**
 * Get full request and client information for tracking
 * @param req Express request object 
 * @returns Object with tracking information
 */
export function getRequestTrackingInfo(req: Request): Record<string, any> {
  const ip = getClientIP(req);
  const userAgent = truncateUserAgent(req.headers['user-agent']);
  const ipInfo = getIPLocationInfo(ip);
  
  return {
    ip,
    userAgent,
    ipInfo,
    headers: {
      referer: req.headers.referer,
      origin: req.headers.origin,
      host: req.headers.host,
    },
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
  };
}