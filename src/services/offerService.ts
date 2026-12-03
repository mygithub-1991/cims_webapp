import { api } from './api';
import { API_ENDPOINTS } from '../config';

export interface Offer {
  id: number;
  name: string;
  offer_type: 'percent' | 'flat' | 'perk';
  value: number;
  description?: string;
  is_active: boolean;
}

/** Discount in rupees for a list fee; perks give no money off. */
export const offerDiscount = (listFee: number, offer?: Offer | null): number => {
  if (!offer || !(listFee > 0)) return 0;
  const d = offer.offer_type === 'percent' ? (listFee * offer.value) / 100 : offer.offer_type === 'flat' ? offer.value : 0;
  return Math.round(Math.min(Math.max(d, 0), listFee) * 100) / 100;
};

export const offerLabel = (o: Offer) =>
  o.offer_type === 'percent' ? `${o.name} (${o.value}% off)` : o.offer_type === 'flat' ? `${o.name} (₹${o.value} off)` : o.name;

const BASE = API_ENDPOINTS.OFFERS.replace(/\/$/, '');   // config ends with '/', so ids must not add a second one

export const offerService = {
  getAll: (activeOnly = false) => api.get<Offer[]>(API_ENDPOINTS.OFFERS, { params: { active_only: activeOnly } }),
  create: (d: Partial<Offer>) => api.post<Offer>(API_ENDPOINTS.OFFERS, d),
  update: (id: number, d: Partial<Offer>) => api.put<Offer>(`${BASE}/${id}`, d),
  delete: (id: number) => api.delete<{ message: string }>(`${BASE}/${id}`),
};
