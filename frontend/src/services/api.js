import axios from "axios";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const api = axios.create({
  baseURL: API_URL ? `${API_URL}/api/v1` : "/api/v1",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthRoute = url.includes("/auth/login") || url.includes("/auth/register");

    if (status === 401 && !isAuthRoute && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export const getApiError = (error) =>
  error.response?.data?.message || error.message || "Request failed";

export const uploadsUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return API_URL ? `${API_URL}${path}` : path;
};

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => api.get("/auth/me"),
};

export const chequeAPI = {
  process: (formData, useAgents = false) =>
    api.post(`/cheques/process${useAgents ? "?mode=agent" : ""}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000,
    }),
  getHistory: (params) => api.get("/cheques/history", { params }),
  getById: (id) => api.get(`/cheques/${id}`),
  getStats: () => api.get("/cheques/stats"),
};

export default api;
