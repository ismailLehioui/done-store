import { setUserInfo } from "@/service/auth.service";
import { baseApi } from "./baseApi"
import { userLoggedIn } from "../slice/userSlice";

const AUTH_URL = '/auth'

export const authApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        userLogin: build.mutation({
            query: (loginData) => ({
                url: `${AUTH_URL}/login`,
                method: 'POST',
                data: loginData,
            }),
            async onQueryStarted(arg, { queryFulfilled, dispatch }) {
                try {
                    const result = (await queryFulfilled).data;
                    setUserInfo({ accessToken: result.accessToken });
                    dispatch(userLoggedIn(result.user))
                } catch (error) {
                }
            },
        }),
        userSignUp: build.mutation({
            query: (data) => ({
                url: `${AUTH_URL}/signup`,
                method: 'POST',
                data,
                headers: { 'Content-Type': 'multipart/form-data'},
            }),
        }),
        googleLogin: build.mutation({
            query: (credential: string) => ({
                url: `${AUTH_URL}/google`,
                method: 'POST',
                data: { credential },
            }),
            async onQueryStarted(arg, { queryFulfilled, dispatch }) {
                try {
                    const response = await queryFulfilled;
                    const result = (response.data as any)?.data || response.data;
                    if (result?.accessToken) {
                        setUserInfo({ accessToken: result.accessToken });
                        dispatch(userLoggedIn(result.user));
                    }
                } catch (error) {
                }
            },
        }),
    })
})

export const { useUserLoginMutation, useUserSignUpMutation, useGoogleLoginMutation } = authApi