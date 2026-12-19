import httpStatus from "http-status";
import ApiError from "../app/errors/apiError";

type AuthUser = { id?: string; role?: string; [key: string]: any } | null | undefined;

export const isStaff = (user: AuthUser): boolean => user?.role === "admin" || user?.role === "super_admin";

/** Staff can act on anything; a customer only on records they own. */
export const assertOwnerOrStaff = (user: AuthUser, ownerId: string | null | undefined): void => {
    if (isStaff(user)) return;
    if (!user?.id || !ownerId || ownerId !== user.id) {
        throw new ApiError(httpStatus.FORBIDDEN, "Accès refusé");
    }
};

/** Keeps only the listed keys of an untrusted body. */
export const pickFields = <T extends Record<string, unknown>>(body: T, fields: readonly string[]): Partial<T> =>
    Object.fromEntries(Object.entries(body || {}).filter(([key]) => fields.includes(key))) as Partial<T>;
