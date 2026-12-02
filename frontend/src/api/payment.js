import api from './client';

export const paymentApi = {
  createVnpayUrl: async (bookingId, payload = {}) => {
    const { data } = await api.post('/payment/create-vnpay-url', { bookingId, ...payload });
    return data;
  },

  verifyVnpayReturn: async (queryString) => {
    const normalizedQuery = queryString && !queryString.startsWith('?') ? `?${queryString}` : (queryString || '');
    const { data } = await api.get(`/payment/vnpay-return${normalizedQuery}`);
    return data;
  },
};
