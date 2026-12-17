import { Announcement, AnnouncementPlacement } from "@/types/announcements";
import { tagTypes } from "../tag-types";
import { baseApi } from "./baseApi";

const ANNOUNCEMENTS_URL = "/announcements";
const multipart = { "Content-Type": "multipart/form-data" };

const announcementsApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        /** Active announcements for one placement (the homepage carousel when omitted). */
        getAnnouncements: build.query<Announcement[], AnnouncementPlacement | void>({
            query: (placement) => ({ url: ANNOUNCEMENTS_URL, method: "GET", params: placement ? { placement } : undefined }),
            providesTags: [tagTypes.announcement],
        }),
        getAdminAnnouncements: build.query<Announcement[], void>({
            query: () => ({ url: `${ANNOUNCEMENTS_URL}/admin`, method: "GET" }),
            providesTags: [tagTypes.announcement],
        }),
        addAnnouncement: build.mutation<Announcement, FormData>({
            query: (data) => ({ url: ANNOUNCEMENTS_URL, method: "POST", data, headers: multipart }),
            invalidatesTags: [tagTypes.announcement],
        }),
        updateAnnouncement: build.mutation<Announcement, { id: string; data: FormData }>({
            query: ({ id, data }) => ({ url: `${ANNOUNCEMENTS_URL}/${id}`, method: "PATCH", data, headers: multipart }),
            invalidatesTags: [tagTypes.announcement],
        }),
        deleteAnnouncement: build.mutation<void, string>({
            query: (id) => ({ url: `${ANNOUNCEMENTS_URL}/${id}`, method: "DELETE" }),
            invalidatesTags: [tagTypes.announcement],
        }),
    }),
});

export const {
    useGetAnnouncementsQuery,
    useGetAdminAnnouncementsQuery,
    useAddAnnouncementMutation,
    useUpdateAnnouncementMutation,
    useDeleteAnnouncementMutation,
} = announcementsApi;
