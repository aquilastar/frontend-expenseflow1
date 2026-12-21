// frontend/src/contexts/CompanyContext.tsx - SIMPLIFIED 2-ROLE SYSTEM
import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  ReactNode,
} from "react";
import api, { parseApiError } from "../services/api";

// ========== TYPE DEFINITIONS ==========

interface Company {
  id: string;
  _id: string;
  name: string;
  industry: string;
  currency: string;
  settings?: {
    expenseThreshold?: number | null;
  };
  address?: string;
  phone?: string;
  website?: string;
  email?: string;
  description?: string;
  logo?: string;
  isActive: boolean;
  adminId?: string;
  managerIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface CompanyUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  globalRole: string; // "admin" or "manager"
  joinedAt: string;
}

interface CreateCompanyData {
  name: string;
  industry: string;
  currency?: string;
  address?: string;
  phone?: string;
  website?: string;
  email?: string;
  description?: string;
  logo?: string;
}

interface UpdateCompanyData {
  name?: string;
  industry?: string;
  currency?: string;
  address?: string;
  phone?: string;
  website?: string;
  email?: string;
  description?: string;
  logo?: string;
  isActive?: boolean;
}

interface CompanyContextType {
  company: Company | null;
  loading: boolean;
  error: string | null;

  // Actions
  fetchCompany: () => Promise<Company | null>;
  createCompany: (companyData: CreateCompanyData) => Promise<{
    success: boolean;
    company?: Company;
    error?: string;
    fieldErrors?: Record<string, string>;
  }>;
  updateCompany: (companyData: UpdateCompanyData) => Promise<{
    success: boolean;
    company?: Company;
    error?: string;
    fieldErrors?: Record<string, string>;
  }>;
  deleteCompany: () => Promise<{
    success: boolean;
    error?: string;
  }>;
  getCompanyUsers: () => Promise<{
    success: boolean;
    users?: CompanyUser[];
    error?: string;
  }>;

  // Helpers
  hasCompany: boolean;
  isAdmin: boolean;
}

interface CompanyProviderProps {
  children: ReactNode;
}

// ========== CONTEXT CREATION ==========

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

// ========== PROVIDER COMPONENT ==========

export const CompanyProvider: React.FC<CompanyProviderProps> = ({
  children,
}) => {
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasFetchedRef = useRef(false);

  // Fetch company — guarded to fire only once per session
  const fetchCompany = useCallback(async (): Promise<Company | null> => {
    // Prevent duplicate fetches
    if (hasFetchedRef.current) {
      return company;
    }
    hasFetchedRef.current = true;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get("/companies");

      if (response.data.success) {
        const companyData = response.data.company;

        if (companyData) {
          setCompany(companyData);
          return companyData;
        } else {
          setCompany(null);
          return null;
        }
      } else {
        throw new Error(response.data.error || "Failed to fetch company");
      }
    } catch (err: any) {
      const fallback =
        err.code === "ERR_NETWORK" || err.code === "ERR_CONNECTION_REFUSED"
          ? "Server is unreachable. Please check your connection."
          : "Failed to load company";
      setError(parseApiError(err, fallback).message);

      setCompany(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Create new company
  const createCompany = useCallback(
    async (
      companyData: CreateCompanyData,
    ): Promise<{
      success: boolean;
      company?: Company;
      error?: string;
      fieldErrors?: Record<string, string>;
    }> => {
      setLoading(true);
      setError(null);

      try {
        const response = await api.post("/companies", companyData);

        if (response.data.success) {
          // Set as current company
          setCompany(response.data.company);

          return { success: true, company: response.data.company };
        } else {
          throw new Error(response.data.error || "Failed to create company");
        }
      } catch (err: any) {
        const parsed = parseApiError(err, "Failed to create company");
        const errorMsg = parsed.message;
        setError(errorMsg);
        return {
          success: false,
          error: errorMsg,
          fieldErrors: parsed.fieldErrors,
        };
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Update company
  const updateCompany = useCallback(
    async (
      companyData: UpdateCompanyData,
    ): Promise<{
      success: boolean;
      company?: Company;
      error?: string;
      fieldErrors?: Record<string, string>;
    }> => {
      if (!company) {
        return { success: false, error: "No company to update" };
      }

      setLoading(true);
      setError(null);

      try {
        const companyId = company.id || company._id;
        const response = await api.put(`/companies/${companyId}`, companyData);

        if (response.data.success) {
          setCompany(response.data.company);

          return { success: true, company: response.data.company };
        } else {
          throw new Error(response.data.error || "Failed to update company");
        }
      } catch (err: any) {
        const parsed = parseApiError(err, "Failed to update company");
        const errorMsg = parsed.message;
        setError(errorMsg);
        return {
          success: false,
          error: errorMsg,
          fieldErrors: parsed.fieldErrors,
        };
      } finally {
        setLoading(false);
      }
    },
    [company],
  );

  // Delete company
  const deleteCompany = useCallback(async (): Promise<{
    success: boolean;
    error?: string;
  }> => {
    if (!company) {
      return { success: false, error: "No company to delete" };
    }

    setLoading(true);
    setError(null);

    try {
      const companyId = company.id || company._id;
      const response = await api.delete(`/companies/${companyId}`);

      if (response.data.success) {
        setCompany(null);

        return { success: true };
      } else {
        throw new Error(response.data.error || "Failed to delete company");
      }
    } catch (err: any) {
      const errorMsg = parseApiError(err, "Failed to delete company").message;
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  }, [company]);

  // Get company users
  const getCompanyUsers = useCallback(async (): Promise<{
    success: boolean;
    users?: CompanyUser[];
    error?: string;
  }> => {
    if (!company) {
      return { success: false, error: "No company selected" };
    }

    setLoading(true);
    setError(null);

    try {
      const companyId = company.id || company._id;
      const response = await api.get(`/companies/${companyId}/users`);

      if (response.data.success) {
        return {
          success: true,
          users: response.data.users || [],
        };
      } else {
        throw new Error(response.data.error || "Failed to fetch company users");
      }
    } catch (err: any) {
      const errorMsg = parseApiError(
        err,
        "Failed to fetch company users",
      ).message;
      setError(errorMsg);
      return {
        success: false,
        error: errorMsg,
      };
    } finally {
      setLoading(false);
    }
  }, [company]);

  // Initialize on mount — fires once
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      fetchCompany();
    } else {
      setCompany(null);
    }
  }, []); // stable — fetchCompany is already memoized with []

  // Listen for auth changes (login/logout from other components)
  useEffect(() => {
    const handleAuthChange = () => {
      const token = localStorage.getItem("token");
      if (token) {
        // Reset guard so a new login can fetch
        hasFetchedRef.current = false;
        fetchCompany();
      } else {
        hasFetchedRef.current = false;
        setCompany(null);
        setError(null);
      }
    };

    window.addEventListener("authChange", handleAuthChange);
    return () => window.removeEventListener("authChange", handleAuthChange);
  }, [fetchCompany]);

  // Determine if user is admin
  // TODO: derive from AuthContext once circular dependency is resolved
  const isAdmin = false;

  // Memoized context value — prevents cascading re-renders to consumers
  const contextValue = useMemo<CompanyContextType>(() => ({
    company,
    loading,
    error,

    // Actions
    fetchCompany,
    createCompany,
    updateCompany,
    deleteCompany,
    getCompanyUsers,

    // Helpers
    hasCompany: !!company,
    isAdmin,
  }), [company, loading, error, fetchCompany, createCompany, updateCompany, deleteCompany, getCompanyUsers, isAdmin]);

  return (
    <CompanyContext.Provider value={contextValue}>
      {children}
    </CompanyContext.Provider>
  );
};

// ========== CUSTOM HOOK ==========

export const useCompany = (): CompanyContextType => {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error("useCompany must be used within CompanyProvider");
  }
  return context;
};
