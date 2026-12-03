import api from './client';

export const adminApi = {
  getDashboard: async () => {
    const { data } = await api.get('/admin/dashboard');
    return data.data;
  },

  getBookingSummary: async () => {
    const { data } = await api.get('/admin/booking-summary');
    return data.data;
  },

  getReport: async () => {
    const { data } = await api.get('/admin/report');
    return data.data;
  },

  getAllTransactions: async () => {
    const { data } = await api.get('/transactions/admin/all');
    return data.data || [];
  },

  updateTransactionStatus: async (id, status) => {
    const { data } = await api.put(`/transactions/admin/${id}/status`, { status });
    return data;
  }
};