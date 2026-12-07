import { waUrl } from './whatsapp';

test('adds +91 to a 10 digit number', () => {
  expect(waUrl('98765 43210', 'hi')).toBe('https://wa.me/919876543210?text=hi');
});
test('keeps a number that already has a country code', () => {
  expect(waUrl('+91-98765-43210', 'x')).toBe('https://wa.me/919876543210?text=x');
});
test('encodes the message', () => {
  expect(waUrl('9876543210', 'Fees ₹5,000\nthanks')).toContain('text=Fees%20%E2%82%B95%2C000%0Athanks');
});
test('returns null without a number', () => {
  expect(waUrl('', 'x')).toBeNull();
  expect(waUrl(undefined, 'x')).toBeNull();
  expect(waUrl('n/a', 'x')).toBeNull();
});
