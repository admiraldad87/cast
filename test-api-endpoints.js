const endpoints = [
  { method: 'GET', url: '/api/creators', name: 'Creators List' },
  { method: 'GET', url: '/api/creators/random', name: 'Random Creators' },
  { method: 'GET', url: '/api/creators/top', name: 'Top Creators' },
  { method: 'GET', url: '/api/collections', name: 'Collections (No Auth)' },
  { method: 'GET', url: '/api/collections?all=true', name: 'All Public Collections' },
  { method: 'GET', url: '/api/casts', name: 'Casts List' },
  { method: 'GET', url: '/api/casts?sort=random', name: 'Random Casts' },
  { method: 'GET', url: '/api/categories', name: 'Categories' },
  { method: 'GET', url: '/api/creeks/popular', name: 'Popular Creeks' },
  { method: 'GET', url: '/api/stats/overview', name: 'Stats Overview' },
  { method: 'GET', url: '/api/tutorials/latest', name: 'Latest Tutorials' },
  { method: 'GET', url: '/api/lures', name: 'Lures List' },
  { method: 'GET', url: '/api/menu?type=main', name: 'Main Menu' },
  { method: 'GET', url: '/api/forum/categories', name: 'Forum Categories' },
  { method: 'GET', url: '/api/weather-enhanced/alerts', name: 'Weather Alerts' }
];

async function testEndpoints() {
  console.log('Testing API Endpoints:\n');
  
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`http://localhost:5000${endpoint.url}`, {
        method: endpoint.method,
        headers: {
          'Accept': 'application/json'
        }
      });
      
      const status = response.status;
      const contentType = response.headers.get('content-type');
      const isJson = contentType && contentType.includes('application/json');
      
      if (status === 200 && isJson) {
        console.log(`✅ ${endpoint.name}: OK (${status})`);
      } else if (status === 401) {
        console.log(`🔒 ${endpoint.name}: Requires Auth (${status})`);
      } else if (!isJson) {
        console.log(`❌ ${endpoint.name}: Returns HTML instead of JSON (${status})`);
      } else {
        console.log(`❌ ${endpoint.name}: Failed (${status})`);
      }
    } catch (error) {
      console.log(`❌ ${endpoint.name}: Error - ${error.message}`);
    }
  }
}

testEndpoints();
