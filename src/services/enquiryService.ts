import { api } from './api';
import { API_ENDPOINTS } from '../config';

export type EnquiryStatus = 'new' | 'contacted' | 'visited' | 'offer_given' | 'converted' | 'lost';
export const ENQUIRY_STATUSES: EnquiryStatus[] = ['new', 'contacted', 'visited', 'offer_given', 'converted', 'lost'];

export interface Enquiry {
  id: number;
  academic_year: string;
  child_name: string;
  parent_name?: string;
  contact_number: string;
  class_name?: string;
  school_name?: string;
  source?: string;
  referred_by?: string;
  status: EnquiryStatus;
  lost_reason?: string;
  next_followup?: number;
  notes?: string;
  offer_id?: number;
  converted_student_id?: number;
}

const E = API_ENDPOINTS.ENQUIRIES;
const B = E.replace(/\/$/, '');   // config ends with '/', so ids and sub-paths must not add a second one

export const enquiryService = {
  // academic_year is passed explicitly: the api interceptor only auto-adds it for students/batches/fees/etc.
  getAll: (params: { academic_year?: string; status?: string; q?: string; due?: boolean }) => api.get<Enquiry[]>(E, { params }),
  check: (phone: string) => api.get<{ enquiries: number; students: number }>(`${B}/check`, { params: { phone } }),
  create: (d: Partial<Enquiry>) => api.post<Enquiry>(E, d),
  update: (id: number, d: Partial<Enquiry>) => api.put<Enquiry>(`${B}/${id}`, d),
  followUp: (id: number, d: { note: string; next_followup?: number; status?: EnquiryStatus }) => api.post<Enquiry>(`${B}/${id}/followup`, d),
  delete: (id: number) => api.delete<{ message: string }>(`${B}/${id}`),
};
