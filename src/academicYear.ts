// Selected academic year, shared by React (context) and the axios layer (plain module).
// sessionStorage: a new tab / browser start opens on the current year
const KEY = 'cims_academic_year';

export function getSelectedYear(): string | null {
  return sessionStorage.getItem(KEY);
}

export function setSelectedYear(label: string): void {
  sessionStorage.setItem(KEY, label);
}

// Endpoints whose data belongs to a single academic year. Schools and teachers are shared masters.
const YEAR_SCOPED = /^\/?(students|batches|fee-records|attendance|expenses)\/?$/;

/** GET /students etc. -> filter by the selected year (unless the caller set one explicitly). */
export function isYearScopedList(url?: string): boolean {
  return !!url && YEAR_SCOPED.test(url.split('?')[0]);
}

/** Creating a student/batch/expense stamps it with the selected year. */
const YEAR_STAMPED_CREATE = /^\/?(students|batches|expenses)\/?$/;
export function isYearStampedCreate(url?: string): boolean {
  return !!url && YEAR_STAMPED_CREATE.test(url.split('?')[0]);
}

/** All list endpoints (year-scoped or shared masters) - used to lift the API's default 100-row cap. */
const LIST_ENDPOINTS = /^\/?(students|batches|fee-records|attendance|expenses|schools|teachers)\/?$/;
export function isListEndpoint(url?: string): boolean {
  return !!url && LIST_ENDPOINTS.test(url.split('?')[0]);
}
