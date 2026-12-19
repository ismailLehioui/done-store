import { z } from "zod";

/** An absolute http(s) URL: javascript:, data: and other schemes are refused. */
export const httpUrl = () => z.string().url().regex(/^https?:\/\//i, "The link must start with http:// or https://");
