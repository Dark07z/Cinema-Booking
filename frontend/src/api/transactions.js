import api from './client';

export const transactionApi = {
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
};
