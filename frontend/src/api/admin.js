import api from './client';

export const adminApi = {
  getDashboard: async (params = {}) => {
    const { data } = await api.get('/admin/dashboard', { params });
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

  getAllTransactions: async (params = {}) => {
    const { data } = await api.get('/transactions/admin/all', { params });
    return data;
  },

  updateTransactionStatus: async (id, payloadOrStatus) => {
    const payload =
      typeof payloadOrStatus === 'string' ? { status: payloadOrStatus } : payloadOrStatus;
    const { data } = await api.put(`/transactions/admin/${id}/status`, payload);
    return data;
  },

  queryVnpayTransaction: async (id) => {
    const { data } = await api.post(`/transactions/admin/${id}/query-vnpay`);
    return data;
  },

  createStaff: async (payload) => {
    const { data } = await api.post('/admin/staff', payload);
    return data;
  },

  resendStaffActivation: async (id) => {
    const { data } = await api.post(`/admin/staff/${id}/resend-activation`);
    return data;
  },

  getUsers: async (params = {}) => {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },

  getUserDetails: async (id) => {
    const { data } = await api.get(`/admin/users/${id}`);
    return data.data;
  },

  updateUserRole: async (id, role) => {
    const { data } = await api.put(`/admin/users/${id}/role`, { role });
    return data;
  },

  updateUserStatus: async (id, status) => {
    const { data } = await api.put(`/admin/users/${id}/status`, { status });
    return data;
  },

  updateUserPoints: async (id, payload) => {
    const { data } = await api.put(`/admin/users/${id}/points`, payload);
    return data;
  },

   setUserLock: async (id, isLocked) => {
    const { data } = await api.put(`/admin/users/${id}/lock`, { isLocked });
    return data;
  },
  
  deleteUser: async (id) => {
    const { data } = await api.delete(`/admin/users/${id}`);
    return data;
  },
};
