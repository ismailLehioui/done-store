import { User } from '@prisma/client';
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import httpStatus from "http-status";
import bcrypt from 'bcrypt';
import { JwtHelpers } from "../../../helpers/jwtHelpers";
import { ILoginResponse, IProps } from "./auth.interface";
import { CloudinaryHelper } from '../../../helpers/uploadHelper';
import { Request } from 'express';
import { ICloudinaryResponse, IUpload } from '../../../interfaces/file';
import { OAuth2Client } from 'google-auth-library';
import config from '../../../config';
import crypto from 'crypto';

const LoginUser = async (user: IProps): Promise<ILoginResponse> => {
    // Same answer for unknown e-mail and wrong password, so the API does not reveal which accounts exist.
    const invalidCredentials = () => new ApiError(httpStatus.UNAUTHORIZED, 'E-mail ou mot de passe incorrect');
    if (typeof user?.email !== 'string' || typeof user?.password !== 'string' || !user.email || !user.password) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'E-mail et mot de passe requis');
    }
    // Case-insensitive: older accounts may have been saved with capitals.
    const isUserExist = await prisma.user.findFirst({
        where: { email: { equals: user.email.trim(), mode: 'insensitive' } },
    })
    if (!isUserExist || !isUserExist.password) {
        throw invalidCredentials();
    }

    const isPassMatched = await bcrypt.compare(user.password, isUserExist.password);
    if (!isPassMatched) {
        throw invalidCredentials();
    }

    const { email, role, id, profileImg } = isUserExist
    const accessToken = JwtHelpers.createAccessToken(
        { email, role, id, profileImg }
    )
    return { accessToken, user: {email, role, id, profileImg} }
}

const SignUpUser = async (req: Request): Promise<User | null> => {
    // Whitelist: a public sign-up is always a customer (role, id, timestamps are never taken from the client).
    const body = JSON.parse(req.body.data || "{}");
    const user = {
        name: String(body.name || "").trim(),
        email: String(body.email || "").trim().toLowerCase(),
        password: String(body.password || ""),
        address: body.address ? String(body.address) : undefined,
        profileImg: undefined as string | undefined,
        role: 'customer' as const,
    };
    if (!user.name || !user.email || user.password.length < 6) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Nom, e-mail et mot de passe (6 caractères minimum) sont requis')
    }
    const file = req.file as IUpload;
    if(file){
        const uploadImage: ICloudinaryResponse = await CloudinaryHelper.uploadFile(file);
        if (uploadImage) {
            user.profileImg = uploadImage.secure_url;
        }else{
            throw new ApiError(httpStatus.EXPECTATION_FAILED, 'Failed to upload image')
        }
    }

    const { password } = user;
    if (password) {
        user.password = await bcrypt.hashSync(password, 12)
    }
    const result = await prisma.user.create({
        data: user
    })
    return result;
}

const LoginWithGoogle = async (credential: string): Promise<ILoginResponse> => {
    if (!credential) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Google credential is required');
    }

    const client = new OAuth2Client(config.google.clientId);
    let payload;
    try {
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: config.google.clientId,
        });
        payload = ticket.getPayload();
    } catch {
        // expired, forged or for another app: a sign-in failure, not a server error
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Connexion Google refusée, réessayez');
    }

    if (!payload?.email || !payload.email_verified) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Google account email is not verified');
    }

    let user = await prisma.user.findUnique({
        where: { email: payload.email },
    });

    if (!user) {
        const randomPassword = await bcrypt.hash(
            `google-${payload.sub}-${crypto.randomUUID()}`,
            12
        );
        user = await prisma.user.create({
            data: {
                name: payload.name || payload.email.split('@')[0],
                email: payload.email,
                password: randomPassword,
                role: 'customer',
                profileImg: payload.picture || null,
            },
        });
    }

    const accessToken = JwtHelpers.createAccessToken({
        email: user.email,
        role: user.role,
        id: user.id,
        profileImg: user.profileImg,
    });

    return {
        accessToken,
        user: {
            email: user.email,
            role: user.role,
            id: user.id,
            profileImg: user.profileImg,
        },
    };
}

export const AuthService = {
    LoginUser,
    SignUpUser,
    LoginWithGoogle
}