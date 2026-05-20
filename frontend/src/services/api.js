import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "";

const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally - redirect to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => api.get("/auth/me"),
};

// ─── Cheques ──────────────────────────────────────
export const chequeAPI = {
  process: (formData, useAgents = false) =>
    api.post(`/cheques/process${useAgents ? "?mode=agent" : ""}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60000,
    }),
  getHistory: (params) => api.get("/cheques/history", { params }),
  getById: (id) => api.get(`/cheques/${id}`),
  getStats: () => api.get("/cheques/stats"),
};

// ─── Accounts ─────────────────────────────────────
export const accountAPI = {
  getMyAccount: () => api.get("/accounts/my"),
  getTransactions: (id) => api.get(`/accounts/${id}/transactions`),
  getLiens: (id) => api.get(`/accounts/${id}/liens`),
};

export default api;