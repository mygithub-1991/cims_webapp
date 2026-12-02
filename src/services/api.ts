import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { API_BASE_URL, TOKEN_KEY } from '../config';
import { getSelectedYear, isYearScopedList, isYearStampedCreate, isListEndpoint } from '../academicYear';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Academic year: lists are filtered by the year picked in the header,
    // and new students/batches/expenses are stamped with it.
    const year = getSelectedYear();
    const method = (config.method || 'get').toLowerCase();

    // The API returns only 100 rows unless told otherwise, which silently truncated lists and totals
    // (e.g. 146 fee records). Ask for everything; callers may still pass their own limit.
    if (method === 'get' && isListEndpoint(config.url)) {
      config.params = { limit: 5000, ...(config.params || {}) };
    }

    if (year) {
      if (method === 'get' && isYearScopedList(config.url)) {
        config.params = { academic_year: year, ...(config.params || {}) };
      } else if (method === 'post' && isYearStampedCreate(config.url) && config.data && typeof config.data === 'object') {
        config.data = { academic_year: year, ...config.data };
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Generic API methods
export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.get<T>(url, config).then(res => res.data),

  post: <T>(url: string, data?: any, config?: AxiosRequestConfig) =>
    apiClient.post<T>(url, data, config).then(res => res.data),

  put: <T>(url: string, data?: any, config?: AxiosRequestConfig) =>
    apiClient.put<T>(url, data, config).then(res => res.data),

  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.delete<T>(url, config).then(res => res.data),
};

export default apiClient;
