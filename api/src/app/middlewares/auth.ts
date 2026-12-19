import { NextFunction, Request, Response } from "express";
import ApiError from "../errors/apiError";
import httpStatus from "http-status";
import { JwtHelpers } from "../../helpers/jwtHelpers";
import config from "../../config";
import { Secret } from "jsonwebtoken";
import prisma from "../../shared/prisma";

const auth = (...authRules: string[]) => async (req:Request, res:Response, next: NextFunction) => {

    try {
        const token = req.headers.authorization;
        if(!token){
            throw new ApiError(httpStatus.UNAUTHORIZED, 'Token is not found !');
        }
        let verifiedToken;
        try {
            verifiedToken = JwtHelpers.verifiedAccessToken(token, config.jwt_secret as Secret);
        } catch {
            // Expired, forged or malformed token: the client must sign in again (401), not a server error.
            throw new ApiError(httpStatus.UNAUTHORIZED, 'Session expirée, reconnectez-vous');
        }

        // The role in the token can be stale: read the account now, so a deleted user or a revoked admin loses access at once.
        const account = verifiedToken?.id
            ? await prisma.user.findUnique({ where: { id: verifiedToken.id }, select: { role: true, email: true } })
            : null;
        if (!account) {
            throw new ApiError(httpStatus.UNAUTHORIZED, 'Session expirée, reconnectez-vous');
        }

        req.user = { ...verifiedToken, role: account.role, email: account.email };

        if(authRules.length && !authRules.includes(account.role as string)){
            throw new ApiError(httpStatus.FORBIDDEN, 'Accès refusé');
        }
        next();
    } catch (error) {
        next(error)
    }
}

export default auth;
