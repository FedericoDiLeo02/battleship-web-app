import { randomBytes } from 'crypto';

// Generates a 6-character alphanumeric tournament code.

export function generateTournamentCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = randomBytes(6);
  return Array.from(bytes)
    .map(b => chars[b % chars.length])
    .join('');
}