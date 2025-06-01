/**
 * Admin API utility for making authenticated admin requests
 * This ensures all admin API requests include proper JWT authentication headers
 */

import { fetchWithAuth } from './jwt-auth';

// Helper function to make authenticated API calls
const apiRequest = async (url: string, options: RequestInit = {}) => {
  return fetchWithAuth(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
};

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
  // Get JWT token directly from localStorage
  const token = localStorage.getItem('auth_token');

  // Prepare request options with proper headers
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'X-API-Request': 'true',
  };

  // Add Authorization header if token exists
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options: RequestInit = {
    method,
    headers,
    credentials: 'include',
  };

  // Add body for POST and PUT requests
  if ((method === 'POST' || method === 'PUT') && data) {
    options.body = JSON.stringify(data);
  }

  // Make the request
  console.log(`Admin API Request: ${method} ${endpoint}`);
  console.log('Admin token available:', !!token, token ? `(first 10 chars: ${token.substring(0, 10)}...)` : '');

  const response = await fetch(endpoint, options);

  // Log response status for debugging
  console.log(`Admin API Response: ${response.status} ${response.statusText} for ${endpoint}`);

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

    // Log specific types of auth errors
    if (response.status === 401) {
      console.error('Admin API authentication error - not logged in:', errorMessage);
    } else if (response.status === 403) {
      console.error('Admin API authorization error - not an admin user:', errorMessage);
    } else {
      console.error(`Admin API error (${response.status}):`, errorMessage);
    }

    throw new Error(errorMessage);
  }

  return response;
}

export default {
  request: adminApiRequest
};

export interface Lure {
    id: number;
    name: string;
    weight: number;
    color: string;
    lure_type: string;
    image_url: string;
}

export const deleteLure = async (id: number): Promise<void> => {
  console.log('API Request: DELETE /api/admin/lures/' + id);
  const token = localStorage.getItem('auth_token');
  console.log('Token available:', !!token);

  const response = await apiRequest(`/api/admin/lures/${id}`, {
    method: 'DELETE'
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Failed to delete lure' }));
    throw new Error(error.message || 'Failed to delete lure');
  }
};

export const fetchLures = async (): Promise<Lure[]> => {
  console.log('API Request: GET /api/admin/lures');
  const token = localStorage.getItem('auth_token');
  console.log('Token available:', !!token);

  const response = await apiRequest('/api/admin/lures');

  if (!response.ok) {
    throw new Error('Failed to fetch lures');
  }

  return response.json();
};