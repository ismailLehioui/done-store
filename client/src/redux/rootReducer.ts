import { baseApi } from "./api/baseApi";
import authSliceReducer  from "./slice/userSlice";
import shopReducer from "./slice/shopSlice";
export const reducer = {
    [baseApi.reducerPath]: baseApi.reducer,
    auth: authSliceReducer,
    shop: shopReducer
}