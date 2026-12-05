// src/services/axios.js
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";

const api = axios.create({
  baseURL: API_URL,
});

// Har bir so'rovga token va (SUPERADMIN uchun) tanlangan filial qo'shiladi
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const role = localStorage.getItem("role");
    const branchId = localStorage.getItem("branch_id");
    // So'rovda X-Branch-Id aniq berilgan bo'lsa (masalan formadan), uni bosmaymiz
    if (role === "SUPERADMIN" && branchId && !config.headers["X-Branch-Id"]) {
      config.headers["X-Branch-Id"] = branchId;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = error.config?.url?.includes("/auth/login");

    // Token yaroqsiz: login sahifasiga
    if (error.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("branch_id");
      window.location.href = "/login";
    }

    // Tanlangan filial o'chirilgan bo'lsa: tanlovni tozalab qayta yuklaymiz
    if (
      error.response?.status === 404 &&
      error.response?.data?.message === "Tanlangan filial topilmadi"
    ) {
      localStorage.removeItem("branch_id");
      window.location.reload();
    }

    return Promise.reject(error);
  },
);

export default api;