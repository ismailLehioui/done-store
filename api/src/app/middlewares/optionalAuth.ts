import { NextFunction, Request, Response } from "express";
import { Secret } from "jsonwebtoken";
import config from "../../config";
import { JwtHelpers } from "../../helpers/jwtHelpers";
import prisma from "../../shared/prisma";

/**
 * For routes open to visitors: when a valid token is sent, req.user is set (with the current role from the database);
 * a missing or invalid token is ignored instead of rejected.
 */
const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
    const token = req.headers.authorization;
    if (!token) return next();
    try {
        const verified = JwtHelpers.verifiedAccessToken(token, config.jwt_secret as Secret);
        const account = verified?.id
            ? await prisma.user.findUnique({ where: { id: verified.id }, select: { id: true, role: true, email: true } })
            : null;
        if (account) req.user = { ...verified, ...account };
    } catch {
        // Expired or forged token: continue as a visitor.
    }
    next();
};

export default optionalAuth;
