import { api } from './api';
import { API_ENDPOINTS } from '../config';
import { Student, PaginationParams } from '../types';

export const studentService = {
  // Get all students
  getAll: async (params?: PaginationParams & { batch_id?: number; include_cancelled?: boolean }): Promise<Student[]> => {
    return await api.get<Student[]>(API_ENDPOINTS.STUDENTS, { params });
  },

  // Cancel an admission (fees are kept; refund is an optional approved exception)
  cancelAdmission: async (id: number, data: {
    reason: string; refund_amount?: number; refund_mode?: string; refund_reason?: string; reference?: string;
  }): Promise<Student> => {
    return await api.post<Student>(`${API_ENDPOINTS.STUDENTS}/${id}/cancel`, data);
  },

  reinstate: async (id: number): Promise<Student> => {
    return await api.post<Student>(`${API_ENDPOINTS.STUDENTS}/${id}/reinstate`, {});
  },

  // Get student by ID
  getById: async (id: number): Promise<Student> => {
    return await api.get<Student>(`${API_ENDPOINTS.STUDENTS}/${id}`);
  },

  // Promote a student into another academic year (creates a linked record in that year)
  promote: async (id: number, data: {
    to_academic_year: string;
    batch_id: number;
    total_fees: number;
    payment_mode: string;
    installment_type?: string;
    roll_number?: string;
  }): Promise<Student> => {
    return await api.post<Student>(`${API_ENDPOINTS.STUDENTS}/${id}/promote`, data);
  },

  // Create student
  create: async (data: Partial<Student>): Promise<Student> => {
    return await api.post<Student>(API_ENDPOINTS.STUDENTS, data);
  },

  // Update student
  update: async (id: number, data: Partial<Student>): Promise<Student> => {
    return await api.put<Student>(`${API_ENDPOINTS.STUDENTS}/${id}`, data);
  },

  // Soft delete student
  softDelete: async (id: number, reason: string): Promise<{ message: string }> => {
    return await api.delete<{ message: string }>(`${API_ENDPOINTS.STUDENTS}/${id}?soft=true&reason=${encodeURIComponent(reason)}`);
  },

  // Hard delete student (permanent)
  hardDelete: async (id: number, reason: string): Promise<{ message: string }> => {
    return await api.delete<{ message: string }>(`${API_ENDPOINTS.STUDENTS}/${id}?soft=false&reason=${encodeURIComponent(reason)}`);
  },

  // Legacy method (defaults to soft delete)
  delete: async (id: number): Promise<{ message: string }> => {
    return await api.delete<{ message: string }>(`${API_ENDPOINTS.STUDENTS}/${id}`);
  },

  // Restore deleted student
  restore: async (id: number): Promise<Student> => {
    return await api.post<Student>(`${API_ENDPOINTS.STUDENTS}/${id}/restore`);
  },
};
