import rateLimit from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, _next) => {
    throw new AppError(429, 'TOO_MANY_REQUESTS', 'Too many requests, please try again later.');
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, _next) => {
    throw new AppError(429, 'TOO_MANY_REQUESTS', 'Too many authentication attempts, please try again later.');
  },
});

// Dedicated limiter for the password (credential) login endpoint.
// Uses both IP and account identifier so a single bot IP or a
// distributed attack on one account gets throttled early.
export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const identifier = String(req.body?.identifier ?? '').trim().toLowerCase();
    return identifier ? `login:${req.ip}:${identifier}` : `login:${req.ip}`;
  },
  handler: (_req, _res, _next) => {
    throw new AppError(429, 'TOO_MANY_REQUESTS', 'Too many login attempts, please wait a minute and try again.');
  },
});

export const passwordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, _next) => {
    throw new AppError(429, 'TOO_MANY_REQUESTS', 'Too many password reset attempts, please try again later.');
  },
});

export const publicLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, _next) => {
    throw new AppError(429, 'TOO_MANY_REQUESTS', 'Too many requests, please try again later.');
  },
});

// ---------------------------------------------------------------
// Account lockout guard: temporary lock after repeated failures.
// In-memory (single instance OK). Two scopes are tracked so that a
// third party cannot lock a victim's account with 10 bogus tries:
//   - IP + identifier: 10 failures -> 5 min lock (the usual case)
//   - identifier only: 30 failures -> 15 min lock (distributed attack)
// The counters reset on a successful login.
// ---------------------------------------------------------------
const WINDOW_MS = 15 * 60 * 1000;
const PAIR_MAX_FAILURES = 10;
const ID_MAX_FAILURES = 30;
const PAIR_LOCK_MS = 5 * 60 * 1000;
const ID_LOCK_MS = 15 * 60 * 1000;
const MAX_LOCK_MS = 30 * 60 * 1000;

const failures = new Map(); // key -> [timestamps]

const normalize = (identifier) => String(identifier ?? '').trim().toLowerCase();
const pairKey = (identifier, ip) => `${ip ?? 'no-ip'}|${normalize(identifier)}`;
const idKey = (identifier) => `id|${normalize(identifier)}`;

function prune(key, now) {
  const list = failures.get(key);
  if (!list) return;
  const keep = list.filter((t) => now - t < WINDOW_MS);
  if (keep.length === 0) failures.delete(key);
  else failures.set(key, keep);
}

function record(key) {
  if (!key) return;
  const now = Date.now();
  prune(key, now);
  const list = failures.get(key) ?? [];
  list.push(now);
  failures.set(key, list);
}

function lockRemaining(key, threshold, baseMs) {
  const now = Date.now();
  prune(key, now);
  const list = failures.get(key) ?? [];
  if (list.length < threshold) return 0;
  const oldest = list[list.length - threshold];
  const cooldown = Math.min(MAX_LOCK_MS, baseMs * Math.floor(list.length / threshold));
  return Math.max(0, oldest + cooldown - now);
}

export function recordFailedLogin(identifier, ip) {
  record(pairKey(identifier, ip));
  record(idKey(identifier));
  return (failures.get(pairKey(identifier, ip)) ?? []).length;
}

// Returns remaining lock ms (0 when unlocked).
export function loginLockRemainingMs(identifier, ip) {
  return Math.max(
    lockRemaining(pairKey(identifier, ip), PAIR_MAX_FAILURES, PAIR_LOCK_MS),
    lockRemaining(idKey(identifier), ID_MAX_FAILURES, ID_LOCK_MS),
  );
}

export function clearFailedLogins(identifier, ip) {
  failures.delete(pairKey(identifier, ip));
  failures.delete(idKey(identifier));
}

export function assertLoginAllowed(identifier, ip) {
  const remaining = loginLockRemainingMs(identifier, ip);
  if (remaining > 0) {
    const seconds = Math.ceil(remaining / 1000);
    throw new AppError(
      429,
      'ACCOUNT_LOCKED',
      `Account temporarily locked after too many failed attempts. Try again in ${seconds} seconds.`,
    );
  }
}