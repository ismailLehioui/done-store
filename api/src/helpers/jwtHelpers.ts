import jwt, { JwtPayload, Secret } from 'jsonwebtoken';
import config from '../config';


const createAccessToken = (payload: Record<string, unknown>) => {
    return jwt.sign(payload,   config.jwt_secret as string, { expiresIn: config.jwt_expiredIn });
}

const verifiedAccessToken = (token: string, secret?: Secret) => {
    return jwt.verify(token, (secret || config.jwt_secret) as Secret) as JwtPayload
}

export const JwtHelpers = {
    createAccessToken,
    verifiedAccessToken
}