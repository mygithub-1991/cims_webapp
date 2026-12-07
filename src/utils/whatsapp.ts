/** wa.me link for a parent's number; null when there is no usable number. 10-digit Indian numbers get +91. */
export function waUrl(phone: string | undefined, message: string): string | null {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits.length === 10 ? '91' + digits : digits}?text=${encodeURIComponent(message)}`;
}
