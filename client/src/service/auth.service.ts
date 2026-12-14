import { authKey } from "@/constants/storageKey"
import { decodeToken } from "@/utils/jwt";
import { getFromLocalStorage, setLocalStorage } from "@/utils/local-storage"

type UserInfo = Record<string, unknown> & { id: string };

export const setUserInfo = ({ accessToken }: { accessToken: string }) => {
    return setLocalStorage(authKey, accessToken as string);
}

export const getUserInfo = (): UserInfo | null => {
    const authToken = getFromLocalStorage(authKey);
    if (authToken) {
        const decodedToken = decodeToken(authToken);
        if (
            typeof decodedToken === "object" &&
            decodedToken !== null &&
            "id" in decodedToken &&
            typeof decodedToken.id === "string"
        ) {
            return { ...decodedToken, id: decodedToken.id };
        }
    } else {
        return null;
    }
    return null;
}
export const isLoggedIn = () => {
    const authToken = getFromLocalStorage(authKey);
    return !!authToken;
}
export const loggedOut = (key: string) => {
    return localStorage.removeItem(key)
}