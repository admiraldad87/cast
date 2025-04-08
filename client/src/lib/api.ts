import axios from 'axios';

/**
 * Custom axios instance configured specifically for API calls
 * This helps bypass the Vite middleware intercepting our API requests
 */
const api = axios.create({
  baseURL: '/api',  // Use relative path since we're on the same domain
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest', // Tell server it's an AJAX request
    'X-API-Request': 'true'  // Custom header to help identify API requests
  },
  withCredentials: true      // Important for maintaining session cookies
});

// Response interceptor to handle errors
api.interceptors.response.use(
  response => response,
  error => {
    // Log detailed error information
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('API Error Response:', {
        status: error.response.status,
        headers: error.response.headers,
        data: error.response.data
      });
      
      if (error.response.headers['content-type']?.includes('text/html')) {
        console.error('Received HTML instead of JSON. This suggests the request was intercepted by Vite middleware.');
        console.error('HTML content preview:', error.response.data.substring(0, 200));
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error('API Error: No response received', error.request);
    } else {
      // Error in setting up the request
      console.error('API Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

export default api;