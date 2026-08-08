import { api } from "./client";

export interface Expense {
  id: string;
  category: string;
  amount: string;
  currency: string;
  description: string;
  date: string;
  recordedById: string;
  recordedBy: { id: string; fullName: string } | null;
  orderId: string | null;
  order: { id: string; displayId: string; customerName: string } | null;
  workerId: string | null;
  worker: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceSummary {
  income: { total: number; orderCount: number };
  expenses: {
    total: number;
    count: number;
    byCategory: { category: string; total: string; count: number }[];
  };
  profit: number;
  charts: { monthlyIncome: Record<string, number>; monthlyExpenses: Record<string, number> };
}

interface ExpenseFilters {
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export const getExpenses = (filters?: ExpenseFilters) =>
  api.get<{ data: Expense[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>("/admin/expenses", { params: filters as any });

export const createExpense = (data: {
  category: string;
  amount: number;
  description: string;
  date: string;
  orderId?: string;
  workerId?: string;
}) =>
  api.post<Expense>("/admin/expenses", data);

export const updateExpense = (id: string, data: Partial<{
  category: string;
  amount: number;
  description: string;
  date: string;
  orderId: string | null;
  workerId: string | null;
}>) =>
  api.patch<Expense>(`/admin/expenses/${id}`, data);

export const deleteExpense = (id: string) =>
  api.delete(`/admin/expenses/${id}`);

export const getFinanceSummary = (params?: { dateFrom?: string; dateTo?: string }) =>
  api.get<FinanceSummary>("/admin/expenses/summary", { params: params as any });
