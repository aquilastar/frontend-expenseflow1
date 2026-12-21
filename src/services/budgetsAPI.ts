// services/budgetAPI.ts
import api from "./api";

// Define what a Budget looks like
export interface Budget {
  id: string;
  category: string;
  amount: number;
  period: string;
  startDate: string;
  endDate?: string;
  isActive: boolean;
  currentSpending: number;
  remaining: number;
  percentageUsed: number;
  status: "on_track" | "warning" | "exceeded" | "inactive";
  currentPeriod: {
    type: "monthly" | "quarterly" | "yearly" | "custom";
    start: string;
    end: string;
  };
  name?: string;
  description?: string;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBudgetData {
  category: string;
  amount: number;
  period?: string;
  startDate?: string;
  endDate?: string;
  name?: string;
  description?: string;
}

export interface UpdateBudgetData {
  category?: string;
  amount?: number;
  period?: string;
  startDate?: string;
  endDate?: string;
  name?: string;
  description?: string;
  isActive?: boolean;
}

// Budget with spending progress
export type BudgetWithProgress = Budget;

export const budgetAPI = {
  // Get all budgets for user
  getBudgets: async (): Promise<{
    success: boolean;
    count: number;
    budgets: Budget[];
  }> => {
    const response = await api.get("/budgets");
    return response.data;
  },

  // Create new budget
  createBudget: async (
    budgetData: CreateBudgetData
  ): Promise<{
    success: boolean;
    message: string;
    budget: Budget;
  }> => {
    const response = await api.post("/budgets", budgetData);
    return response.data;
  },

  // Update budget
  updateBudget: async (
    id: string,
    budgetData: UpdateBudgetData
  ): Promise<{
    success: boolean;
    message: string;
    budget: Budget;
  }> => {
    const response = await api.put(`/budgets/${id}`, budgetData);
    return response.data;
  },

  // Delete budget
  deleteBudget: async (
    id: string
  ): Promise<{
    success: boolean;
    message: string;
  }> => {
    const response = await api.delete(`/budgets/${id}`);
    return response.data;
  },
};
