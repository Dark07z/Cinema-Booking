import api from './client';

export const transactionApi = {
  getAllTransactions: async (params = {}) => {
    const { data } = await api.get('/transactions/admin/all', { params });
    return data;
  },

  updateTransactionStatus: async (id, status) => {
    const { data } = await api.put(`/transactions/admin/${id}/status`, { status });
    return data;
  },
};
