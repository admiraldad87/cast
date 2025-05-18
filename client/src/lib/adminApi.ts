/**
 * Admin API utility for making authenticated admin requests
 * This ensures all admin API requests include proper JWT authentication headers
 */

/**
 * Make an authenticated admin API request
 * @param method HTTP method (GET, POST, PUT, DELETE)
 * @param endpoint API endpoint (should start with /api/admin/)
 * @param data Optional request data for POST, PUT methods
 * @returns Response from the API
 */
export async function adminApiRequest(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE', 
  endpoint: string, 
  data?: any
): Promise<Response> {
  // Get JWT token from localStorage
  const token = localStorage.getItem('auth_token');
  
  // Prepare request options
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-API-Request': 'true',
    },
    credentials: 'include',
  };
  
  // Add Authorization header if token exists
  if (token) {
    options.headers = {
      ...options.headers,
      'Authorization': `Bearer ${token}`
    };
  }
  
  // Add body for POST and PUT requests
  if ((method === 'POST' || method === 'PUT') && data) {
    options.body = JSON.stringify(data);
  }
  
  // Make the request
  console.log(`Admin API Request: ${method} ${endpoint}`);
  console.log('Admin token available:', !!token);
  
  const response = await fetch(endpoint, options);
  
  // Handle error responses
  if (!response.ok) {
    // Try to get detailed error message from response
    let errorMessage;
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorData.error || `${response.status}: ${response.statusText}`;
    } catch (e) {
      errorMessage = `${response.status}: ${response.statusText}`;
    }
    
    // If unauthorized, redirect to login page
    if (response.status === 401 || response.status === 403) {
      console.error('Admin authentication failed:', errorMessage);
    }
    
    throw new Error(errorMessage);
  }
  
  return response;
}

export default {
  request: adminApiRequest
};