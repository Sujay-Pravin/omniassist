import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface EventTrackRequest {
  customer_id: string;
  event_type: string;
  channel: string;
  product_id?: string;
  product_name?: string;
  metadata?: Record<string, any>;
}

export const apiClient = {
  // Products
  getProducts: async (params?: {
    category?: string;
    search?: string;
    min_price?: number;
    max_price?: number;
  }) => {
    const response = await api.get('/products', { params });
    return response.data;
  },

  getProduct: async (id: string) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  // Events
  trackEvent: async (event: EventTrackRequest) => {
    const response = await api.post('/events/track', event);
    return response.data;
  },

  getCustomerHistory: async (customerId: string) => {
    const response = await api.get(`/events/history/${customerId}`);
    return response.data;
  },

  // Insights
  getCustomerInsight: async (customerId: string) => {
    try {
      const response = await api.get(`/insights/${customerId}`);
      return response.data;
    } catch (error) {
      // Return null if not available yet
      return null;
    }
  },

  generateCustomerInsight: async (customerId: string) => {
    try {
      const response = await api.post(`/insights/generate/${customerId}`);
      return response.data;
    } catch (error) {
      return null;
    }
  },

  // Recommendations
  getRecommendedProducts: async (customerId: string, limit: number = 12) => {
    const response = await api.get(`/recommendations/${customerId}`, {
      params: { limit },
    });
    return response.data;
  },

  // Chat
  sendChatMessage: async (customerId: string, message: string, conversationId?: string) => {
    const response = await api.post('/chat', {
      customer_id: customerId,
      message,
      conversation_id: conversationId,
    });
    return response.data;
  },

  // Employees
  assignEmployee: async (customerId: string, storeId: string, visitId?: string) => {
    const response = await api.post('/assign-employee', {
      customer_id: customerId,
      store_id: storeId,
      visit_id: visitId,
    });
    return response.data;
  },

  getActiveAssignment: async (customerId: string) => {
    const response = await api.get(`/active-assignment/${customerId}`);
    return response.data;
  },

  getEmployeeDashboard: async (employeeId: string) => {
    const response = await api.get(`/employee-dashboard/${employeeId}`);
    return response.data;
  },

  // Analytics
  getAnalytics: async () => {
    const response = await api.get('/analytics');
    return response.data;
  },

  // Stores
  getStores: async () => {
    const response = await api.get('/stores');
    return response.data;
  },

  // Employees
  getEmployees: async () => {
    const response = await api.get('/employees');
    return response.data;
  },

  // Database Reset
  resetDatabase: async () => {
    const response = await api.post('/reset-db');
    return response.data;
  },
};

export default api;
