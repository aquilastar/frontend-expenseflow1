import axios from "axios";
import toast from "react-hot-toast";
import logger from "../utils/logger";

// Ensure VITE_API_URL is set for production
const apiUrl = (import.meta as any).env.VITE_API_URL;
if (!apiUrl && import.meta.env.PROD) {
  logger.error("VITE_API_URL environment variable is not set for production");
}

const baseURL = apiUrl ? `${apiUrl}/api` : "http://localhost:5000/api";

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

let deactivatedRedirectStarted = false;

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (
      typeof Blob !== "undefined" &&
      error.response?.data instanceof Blob
    ) {
      const bodyText = await error.response.data.text();
      try {
        error.response.data = JSON.parse(bodyText);
      } catch {
        error.response.data = { error: bodyText || error.message };
      }
    }

    if (
      error.response?.status === 403 &&
      error.response?.data?.code === "COMPANY_DEACTIVATED"
    ) {
      if (!deactivatedRedirectStarted) {
        deactivatedRedirectStarted = true;
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        delete api.defaults.headers.common["Authorization"];
        window.dispatchEvent(new Event("authChange"));
        if (window.location.pathname !== "/company-deactivated") {
          window.location.replace("/company-deactivated");
        }
      }
      return Promise.reject(error);
    }

    // Global toast for failures (skipping 401 because AuthContext handles redirects directly)
    if (error.response?.status !== 401 && error.response?.status >= 400) {
      toast.error(
        parseApiError(error, "An unexpected error occurred.").message,
      );
    }
    if (error.response?.status === 401) {
      // Clear localStorage
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      // Remove Authorization header
      delete api.defaults.headers.common["Authorization"];

      // Dispatch event to trigger state update rather than hard reload
      window.dispatchEvent(new Event("authChange"));
    }
    return Promise.reject(error);
  },
);

// Updated User interface to match backend
export interface User {
  id: string;
  email: string;
  emailVerified?: boolean;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  globalRole: string;
  preferences: {
    theme: "light" | "dark" | "auto";
    currency: string;
    language: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  registerAsAdmin?: boolean;
  invitationToken?: string;
}

// Helper functions moved here (single export location)
export const getCurrentUser = (): User | null => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    logger.error("Failed to parse user from localStorage:", error);
    return null;
  }
};

export const isAuthenticated = (): boolean => {
  const token = localStorage.getItem("token");
  const user = getCurrentUser();
  return !!token && !!user;
};

export const hasRole = (role: string): boolean => {
  const user = getCurrentUser();
  return user?.globalRole?.toLowerCase() === role.toLowerCase();
};

export const authAPI = {
  logout: async (token: string): Promise<void> => {
    await api.post("/auth/logout", undefined, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  register: async (
    userData: RegisterData,
  ): Promise<{
    success: boolean;
    token: string;
    user: User;
    nextStep: "create_company" | "complete";
  }> => {
    const response = await api.post("/auth/register", userData);
    return response.data;
  },

  login: async (
    credentials: LoginCredentials,
  ): Promise<{
    success: boolean;
    message: string;
    token: string;
    user: User;
  }> => {
    const response = await api.post("/auth/login", credentials);
    return response.data;
  },

  getProfile: async (): Promise<{
    success: boolean;
    user: User;
  }> => {
    const response = await api.get("/auth/profile");
    return response.data;
  },

  forgotPassword: async (
    email: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },

  resetPassword: async (
    token: string,
    newPassword: string,
  ): Promise<{ success: boolean; message?: string }> => {
    const response = await api.post("/auth/reset-password", {
      token,
      newPassword,
    });
    return response.data;
  },

  verifyEmail: async (
    token: string,
  ): Promise<{ success: boolean; message?: string }> => {
    const response = await api.post("/auth/verify-email", { token });
    return response.data;
  },

  resendVerification: async (): Promise<{
    success: boolean;
    message?: string;
  }> => {
    const response = await api.post("/auth/resend-verification");
    return response.data;
  },
};

export default api;

export const handleApiError = (
  error: unknown,
  defaultMessage: string = "An error occurred",
): string => parseApiError(error, defaultMessage).message;

export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status?: number;
}

export const parseApiError = (
  error: unknown,
  defaultMessage: string = "An error occurred",
): ParsedApiError => {
  let responseData: any;
  let axiosMessage: string | undefined;
  let status: number | undefined;
  if (error && typeof error === "object" && "response" in error) {
    const axiosError = error as any;
    responseData = axiosError.response?.data;
    axiosMessage = axiosError.message;
    status = axiosError.response?.status;
  } else if (error && typeof error === "object") {
    responseData = error;
  }

  const fieldErrors: Record<string, string> = {};
  if (Array.isArray(responseData?.errors)) {
    for (const item of responseData.errors) {
      if (
        item &&
        typeof item.field === "string" &&
        typeof item.message === "string" &&
        fieldErrors[item.field] === undefined
      ) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  const message =
    responseData?.error ||
    responseData?.message ||
    (error instanceof Error ? error.message : undefined) ||
    axiosMessage ||
    (typeof error === "string" ? error : undefined) ||
    defaultMessage;

  return { message, fieldErrors, status };
};
