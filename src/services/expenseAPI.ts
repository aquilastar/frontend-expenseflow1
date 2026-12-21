// frontend/src/services/expenseAPI.ts

import api from "./api";
import { Receipt } from "./receiptAPI";

export interface Expense {
  _id: string;
  amount: number;
  category: string;
  department?: string;
  description: string;
  date: string;
  vendor?: string;
  companyId: string;
  userId: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  status?: "pending" | "approved" | "rejected" | "paid";
  approvedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  approvedAt?: string;
  receipts?: Receipt[]; // Receipt array
  createdAt: string;
  updatedAt: string;
}

export interface CreateExpenseData {
  amount: number;
  category: string;
  department?: string;
  description: string;
  date: string;
  vendor?: string;
}

export interface UpdateExpenseData {
  amount?: number;
  category?: string;
  department?: string;
  description?: string;
  date?: string;
  vendor?: string;
}

export const expenseAPI = {
  // Create expense
  createExpense: async (
    expenseData: CreateExpenseData,
  ): Promise<{
    success: boolean;
    message: string;
    expense: Expense;
  }> => {
    const response = await api.post("/expenses", expenseData);
    return response.data;
  },

  // Get all expenses for a company
  getExpenses: async (): Promise<{
    success: boolean;
    expenses: Expense[];
    message?: string;
  }> => {
    const response = await api.get("/expenses");
    return {
      success: true,
      expenses: response.data.expenses || response.data || [],
      message: response.data.message,
    };
  },

  // Update expense
  updateExpense: async (
    id: string,
    expenseData: UpdateExpenseData,
  ): Promise<{
    success: boolean;
    message: string;
    expense: Expense;
  }> => {
    const response = await api.put(`/expenses/${id}`, expenseData);
    return response.data;
  },

  // Delete expense
  deleteExpense: async (
    id: string,
  ): Promise<{
    success: boolean;
    message: string;
  }> => {
    const response = await api.delete(`/expenses/${id}`);
    return response.data;
  },

  // Approve expense
  approveExpense: async (
    id: string,
  ): Promise<{
    success: boolean;
    message: string;
    expense?: Expense;
  }> => {
    const response = await api.post(`/expenses/${id}/approve`);
    return response.data;
  },

  // Mark an approved expense as paid
  markAsPaid: async (
    id: string,
  ): Promise<{
    success: boolean;
    message?: string;
    expense?: Expense;
  }> => {
    const response = await api.post(`/expenses/${id}/pay`);
    return response.data;
  },

  // Reject expense
  rejectExpense: async (
    id: string,
    reason: string,
  ): Promise<{
    success: boolean;
    message: string;
    expense?: Expense;
  }> => {
    const response = await api.post(`/expenses/${id}/reject`, { reason });
    return response.data;
  },
};

export default expenseAPI;
