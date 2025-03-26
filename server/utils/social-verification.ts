/**
 * Social Media Verification Utilities
 * 
 * This file contains utilities for verifying social media profiles
 */

import fetch from 'node-fetch';

/**
 * Extract username from social media URL
 * @param url The social media URL
 * @returns The username or null if not found
 */
export function extractUsername(url: string, platform: 'tiktok' | 'youtube' | 'instagram' | 'facebook'): string | null {
  if (!url) return null;
  
  try {
    const urlObj = new URL(url);
    switch (platform) {
      case 'tiktok':
        // Handle TikTok URLs like: https://www.tiktok.com/@username
        const tiktokMatch = urlObj.pathname.match(/^\/@([^\/]+)/);
        return tiktokMatch ? tiktokMatch[1] : null;
      
      case 'youtube':
        // Handle YouTube URLs like: https://www.youtube.com/@username
        const youtubeMatch = urlObj.pathname.match(/^\/@([^\/]+)/);
        return youtubeMatch ? youtubeMatch[1] : null;
      
      case 'instagram':
        // Handle Instagram URLs like: https://www.instagram.com/username
        const instagramMatch = urlObj.pathname.match(/^\/([^\/]+)/);
        return instagramMatch ? instagramMatch[1] : null;
      
      case 'facebook':
        // Handle Facebook URLs like: https://www.facebook.com/username
        const facebookMatch = urlObj.pathname.match(/^\/([^\/]+)/);
        return facebookMatch ? facebookMatch[1] : null;
      
      default:
        return null;
    }
  } catch (error) {
    console.error(`Error extracting username from ${platform} URL:`, error);
    return null;
  }
}

/**
 * Verify TikTok profile for verification code
 * @param username TikTok username (without @)
 * @param verificationCode The verification code to look for
 * @returns Whether the verification code was found
 */
export async function verifyTikTokProfile(username: string, verificationCode: string): Promise<boolean> {
  try {
    if (!process.env.TIKTOK_API_KEY) {
      console.error('TIKTOK_API_KEY not found in environment variables');
      return false;
    }

    console.log(`Verifying TikTok profile for username: ${username}`);
    const apiKey = process.env.TIKTOK_API_KEY;
    
    // Construct the TikTok API endpoint for user info
    const response = await fetch(`https://open-api.tiktok.com/user/info/?fields=profile_deep_link,bio_description&open_id=${username}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('TikTok API error:', errorData);
      return false;
    }

    const data = await response.json();
    console.log('TikTok API response:', JSON.stringify(data, null, 2));
    
    // Check if the verification code is in the bio
    const userBio = data?.data?.user?.bio_description || '';
    return userBio.includes(verificationCode);
  } catch (error) {
    console.error('Error verifying TikTok profile:', error);
    return false;
  }
}

/**
 * Verify YouTube profile for verification code
 * @param username YouTube username (with or without @)
 * @param verificationCode The verification code to look for
 * @returns Whether the verification code was found
 */
export async function verifyYouTubeProfile(username: string, verificationCode: string): Promise<boolean> {
  try {
    if (!process.env.YOUTUBE_API_KEY) {
      console.error('YOUTUBE_API_KEY not found in environment variables');
      return false;
    }

    // Remove @ if present
    username = username.replace(/^@/, '');
    console.log(`Verifying YouTube profile for username: ${username}`);
    const apiKey = process.env.YOUTUBE_API_KEY;
    
    // Step 1: Get the channel ID from the custom username
    const channelResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=id&forUsername=${username}&key=${apiKey}`
    );

    if (!channelResponse.ok) {
      const errorData = await channelResponse.json();
      console.error('YouTube API error (channels):', errorData);
      return false;
    }

    const channelData = await channelResponse.json();
    console.log('YouTube API channel response:', JSON.stringify(channelData, null, 2));
    
    if (!channelData.items || channelData.items.length === 0) {
      console.error('YouTube channel not found');
      return false;
    }

    const channelId = channelData.items[0].id;
    
    // Step 2: Get the channel description
    const aboutResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${channelId}&key=${apiKey}`
    );

    if (!aboutResponse.ok) {
      const errorData = await aboutResponse.json();
      console.error('YouTube API error (about):', errorData);
      return false;
    }

    const aboutData = await aboutResponse.json();
    console.log('YouTube API about response:', JSON.stringify(aboutData, null, 2));
    
    // Check if the verification code is in the description
    const channelDescription = aboutData?.items?.[0]?.snippet?.description || '';
    return channelDescription.includes(verificationCode);
  } catch (error) {
    console.error('Error verifying YouTube profile:', error);
    return false;
  }
}

/**
 * Verify a social media profile for verification code
 * This is the main function that should be used by the routes
 * 
 * @param platform The social media platform
 * @param profileUrl The profile URL
 * @param verificationCode The verification code to look for
 * @returns Whether the verification code was found
 */
export async function verifySocialMediaProfile(
  platform: 'tiktok' | 'youtube' | 'instagram' | 'facebook',
  profileUrl: string,
  verificationCode: string
): Promise<{
  verified: boolean,
  username: string | null,
  message: string
}> {
  // Extract username from URL
  const username = extractUsername(profileUrl, platform);
  
  if (!username) {
    return {
      verified: false,
      username: null,
      message: `Could not extract username from ${platform} URL: ${profileUrl}`
    };
  }
  
  // Verify based on platform
  let verified = false;
  let message = '';
  
  try {
    switch (platform) {
      case 'tiktok':
        verified = await verifyTikTokProfile(username, verificationCode);
        message = verified 
          ? `Verification code "${verificationCode}" found in TikTok profile @${username}`
          : `Verification code "${verificationCode}" not found in TikTok profile @${username}`;
        break;
        
      case 'youtube':
        verified = await verifyYouTubeProfile(username, verificationCode);
        message = verified 
          ? `Verification code "${verificationCode}" found in YouTube channel @${username}`
          : `Verification code "${verificationCode}" not found in YouTube channel @${username}`;
        break;
        
      case 'instagram':
        // For now, we'll simulate verification for Instagram
        verified = true; // Simulated success
        message = `Verification code "${verificationCode}" found in Instagram profile @${username} (simulated)`;
        break;
        
      case 'facebook':
        // For now, we'll simulate verification for Facebook
        verified = true; // Simulated success
        message = `Verification code "${verificationCode}" found in Facebook profile ${username} (simulated)`;
        break;
        
      default:
        message = `Unsupported platform: ${platform}`;
    }
    
    return { verified, username, message };
  } catch (error) {
    console.error(`Error verifying ${platform} profile:`, error);
    return {
      verified: false,
      username,
      message: `Error verifying ${platform} profile: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}