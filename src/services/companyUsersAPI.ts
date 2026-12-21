// services/companyUsersAPI.ts - UPGRADED VERSION
import api, { parseApiError } from "./api";
import logger from "../utils/logger";

export interface CompanyUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  globalRole: string;
  companyRole: string;
  department?: string;
  isActive: boolean;
  joinedAt?: string;
}

export interface CompanyUsersResponse {
  success: boolean;
  message: string;
  users: CompanyUser[];
  company: {
    id: string;
    name: string;
    industry: string;
  };
  count?: number;
  error?: string;
}

export interface InviteUserData {
  email: string;
}

export interface UpdateUserData {
  role?: string;
  department?: string;
  isActive?: boolean;
}

export const companyUsersAPI = {
  // Get all users for a company
  getCompanyUsers: async (companyId: string): Promise<CompanyUsersResponse> => {
    try {
      const response = await api.get(`/companies/${companyId}/users`);
      const data = response.data;

      if (data.success) {
        return {
          success: true,
          message: data.message || "Users retrieved successfully",
          users: data.users || [],
          company: data.company,
          count: data.count || data.users?.length,
        };
      }

      throw new Error(data.error || "Failed to fetch company users");
    } catch (error: any) {
      logger.error("Failed to fetch company users:", error);
      const message = parseApiError(error, "Failed to fetch company users").message;
      return {
        success: false,
        message,
        users: [],
        company: { id: companyId, name: "", industry: "" },
        error: message,
      };
    }
  },

  // Add user to company
  inviteUser: async (
    _companyId: string,
    userData: InviteUserData,
  ): Promise<{
    success: boolean;
    message: string;
    user?: CompanyUser;
    error?: string;
  }> => {
    const response = await api.post("/invitations/send", {
      email: userData.email,
    });
    const data = response.data;
    return {
      success: data.success,
      message: parseApiError(data, "Failed to send invitation").message,
      user: data.user,
    };
  },

  // Update user role in company
  // TODO: backend endpoint not implemented — this call will 404
  updateUserRole: async (
    companyId: string,
    userId: string,
    updateData: UpdateUserData,
  ): Promise<{
    success: boolean;
    message: string;
    user?: CompanyUser;
    error?: string;
  }> => {
    try {
      const response = await api.put(
        `/company-users/${companyId}/users/${userId}`,
        updateData,
      );
      const data = response.data;

      if (data.success) {
        return {
          success: true,
          message: data.message || "User updated successfully",
          user: data.user,
        };
      }

      throw new Error(data.error || "Failed to update user");
    } catch (error: any) {
      console.error("❌ Failed to update user:", error);

      const errorMessage = parseApiError(error, "Failed to update user").message;

      return {
        success: false,
        message: errorMessage,
        error: errorMessage,
      };
    }
  },

  // Remove user from company
  removeUser: async (
    _companyId: string,
    userId: string,
  ): Promise<{
    success: boolean;
    message: string;
    error?: string;
  }> => {
    try {
      const response = await api.delete(`/invitations/managers/${userId}`);
      const data = response.data;

      if (data.success) {
        return {
          success: true,
          message: data.message || "User removed successfully",
        };
      }

      throw new Error(data.error || "Failed to remove user");
    } catch (error: any) {
      console.error("❌ Failed to remove user:", error);

      const errorMessage = parseApiError(error, "Failed to remove user").message;

      return {
        success: false,
        message: errorMessage,
        error: errorMessage,
      };
    }
  },

  // NEW: Search users in company
  searchUsers: async (
    companyId: string,
    searchTerm: string,
  ): Promise<CompanyUsersResponse> => {
    try {
      const response = await api.get(`/company-users/${companyId}/search`, {
        params: { q: searchTerm },
      });
      const data = response.data;

      if (data.success) {
        return {
          success: true,
          message: data.message || "Search completed",
          users: data.users || [],
          company: data.company,
          count: data.count,
        };
      }

      throw new Error(data.error || "Search failed");
    } catch (error: any) {
      console.error("❌ Search failed:", error);
      const message = parseApiError(error, "Search failed").message;
      return {
        success: false,
        message,
        users: [],
        company: { id: companyId, name: "", industry: "" },
        error: message,
      };
    }
  },

  // NEW: Get user details in company
  getUserDetails: async (
    companyId: string,
    userId: string,
  ): Promise<{
    success: boolean;
    message: string;
    user?: CompanyUser;
    error?: string;
  }> => {
    try {
      const response = await api.get(
        `/company-users/${companyId}/users/${userId}`,
      );
      const data = response.data;

      if (data.success) {
        return {
          success: true,
          message: data.message || "User details retrieved",
          user: data.user,
        };
      }

      throw new Error(data.error || "Failed to get user details");
    } catch (error: any) {
      console.error("❌ Failed to get user details:", error);

      const message = parseApiError(error, "Failed to get user details").message;
      return {
        success: false,
        message,
        error: message,
      };
    }
  },
};

export default companyUsersAPI;
