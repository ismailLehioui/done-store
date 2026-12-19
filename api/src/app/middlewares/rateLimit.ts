import rateLimit from 'express-rate-limit';

/**
 * Brute-force protection for the public auth endpoints, counted per IP address.
 * Successful logins do not count, so a normal user is never blocked.
 */
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});

/** Account creation: limits spam sign-ups from one IP address. */
export const signupLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message: 'Trop de comptes créés depuis cette adresse. Réessayez plus tard.' },
});

/** Checkout: stops scripts from flooding the shop with fake orders (and from emptying the stock). */
export const orderLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message: 'Trop de commandes depuis cette adresse. Appelez-nous au 52 548 570.' },
});
