import { create } from 'zustand';

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('cinema_user') || 'null');
  } catch {
    return null;
  }
}

export const useAuthStore = create((set, get) => ({
  user: getStoredUser(),
  token: localStorage.getItem('cinema_token') || null,
  refreshToken: localStorage.getItem('cinema_refresh_token') || null,
  isAuthenticated: Boolean(localStorage.getItem('cinema_token')),
  loading: false,

  setAuth: ({ user, accessToken, refreshToken }) => {
    if (user) localStorage.setItem('cinema_user', JSON.stringify(user));
    if (accessToken) localStorage.setItem('cinema_token', accessToken);
    if (refreshToken) localStorage.setItem('cinema_refresh_token', refreshToken);

    set({
      user,
      token: accessToken,
      refreshToken,
      isAuthenticated: Boolean(accessToken),
    });
  },

  updateUser: (userData) => {
    const updated = { ...get().user, ...userData };
    localStorage.setItem('cinema_user', JSON.stringify(updated));
    set({ user: updated });
  },

  logout: () => {
    localStorage.removeItem('cinema_user');
    localStorage.removeItem('cinema_token');
    localStorage.removeItem('cinema_refresh_token');
    set({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },
}));
