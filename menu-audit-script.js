#!/usr/bin/env node

const fetch = require('node-fetch');

async function auditMenuRoutes() {
  const baseUrl = 'http://localhost:5000';
  
  try {
    // Fetch all menu items
    const menuResponse = await fetch(`${baseUrl}/api/menu?type=main`);
    const menuItems = await menuResponse.json();
    
    console.log('Menu Route Audit Report');
    console.log('======================\n');
    
    const results = [];
    
    for (const item of menuItems) {
      if (item.url && item.url !== '#') {
        try {
          const response = await fetch(`${baseUrl}${item.url}`);
          const content = await response.text();
          
          // Check for common placeholder indicators
          const isPlaceholder = content.includes('Coming Soon') || 
                               content.includes('Under Construction') ||
                               content.includes('Not Implemented') ||
                               content.includes('Page not found') ||
                               response.status === 404;
          
          const result = {
            label: item.label,
            url: item.url,
            status: response.status,
            isPlaceholder,
            needsRedirect: false
          };
          
          // Check if this should redirect to a better route
          if (item.url === '/fishing-tips' && response.status === 200) {
            result.suggestedRedirect = '/tips';
            result.needsRedirect = true;
          }
          
          if (item.url === '/my-creeks' && response.status === 200) {
            result.suggestedRedirect = '/favorites';
            result.needsRedirect = true;
          }
          
          if (item.url === '/saved-locations' && response.status === 200) {
            result.suggestedRedirect = '/favorites';
            result.needsRedirect = true;
          }
          
          if (item.url === '/leaderboards' && response.status === 200) {
            result.suggestedRedirect = '/bass-coins';
            result.needsRedirect = true;
          }
          
          results.push(result);
          
        } catch (error) {
          results.push({
            label: item.label,
            url: item.url,
            status: 'ERROR',
            error: error.message
          });
        }
      }
    }
    
    // Print results
    console.log('Route Status:');
    results.forEach(result => {
      console.log(`${result.url} (${result.label}): ${result.status}${result.needsRedirect ? ` -> REDIRECT TO ${result.suggestedRedirect}` : ''}`);
    });
    
    console.log('\nRoutes that need redirects:');
    const redirectNeeded = results.filter(r => r.needsRedirect);
    if (redirectNeeded.length === 0) {
      console.log('None found - all routes are properly configured');
    } else {
      redirectNeeded.forEach(route => {
        console.log(`${route.url} -> ${route.suggestedRedirect} (${route.label})`);
      });
    }
    
  } catch (error) {
    console.error('Error auditing menu routes:', error);
  }
}

auditMenuRoutes();