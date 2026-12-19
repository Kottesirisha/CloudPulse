import { rateLimit } from 'express-rate-limit';

const rateLimitResponse = {
  success: false,
  message: 'Too many requests. Please try again later.',
};

export function createRateLimiter(limit, windowMs) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json(rateLimitResponse),
  });
}

export const apiRateLimiter = createRateLimiter(300, 15 * 60 * 1000);
export const demoRateLimiter = createRateLimiter(5, 15 * 60 * 1000);
export const simulationRateLimiter = createRateLimiter(10, 15 * 60 * 1000);
