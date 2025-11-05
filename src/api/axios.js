import axios from 'axios';

// Get configuration from environment variables

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
const API_KEY = import.meta.env.VITE_API_KEY || '';

// Detect mode
const isLocalMode = API_BASE_URL.includes('localhost');
const mode = isLocalMode ? '🏠 LOCAL' : '☁️ CLOUD';

// Log API configuration on load

console.log(`📡 Mode: ${mode}`);
console.log(`Base URL: ${API_BASE_URL}`);
console.log(`API Key: ${API_KEY ? '✅ Configured' : '⚠️ Not set'}`);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds timeout for local deployment
  headers: {
    'Content-Type': 'application/json',
    ...(API_KEY && { 'x-api-key': API_KEY }),
  },
});

// Add request interceptor for debugging (optional)
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      console.error('🔒 Unauthorized: Invalid API key');
    } else if (error.response?.status === 404) {
      console.error('❌ Not Found: Endpoint does not exist');
    }
    return Promise.reject(error);
  }
);

export default api;

