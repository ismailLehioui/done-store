import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { ICloudinaryResponse } from '../interfaces/file';
import config from '../config';

cloudinary.config({
    cloud_name: config.cloudinary.name,
    api_key: config.cloudinary.key,
    api_secret: config.cloudinary.secret
});

const upload = multer({ storage: multer.memoryStorage() });

const uploadFile = async (file: any): Promise<ICloudinaryResponse> => {
    if (!file || !file.buffer) {
        throw new Error("File not provided or invalid.");
    }

    return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
            { resource_type: 'auto' },
            (error: any, result: any) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            }
        ).end(file.buffer);
    });
};

/**
 * Public id of an image stored in OUR Cloudinary account, or null for any other URL
 * (TechAPI, external links, another account): those are never touched.
 * e.g. https://res.cloudinary.com/<cloud>/image/upload/v1712/abc/def.jpg -> { publicId: "abc/def", resourceType: "image" }
 */
const parseOwnUrl = (url?: string | null): { publicId: string; resourceType: string } | null => {
    if (!url) return null;
    const prefix = `https://res.cloudinary.com/${config.cloudinary.name}/`;
    if (!url.startsWith(prefix)) return null;
    const match = url.slice(prefix.length).match(/^(image|video|raw)\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i);
    if (!match) return null;
    return { resourceType: match[1], publicId: decodeURIComponent(match[2]) };
};

/** Deletes one of our Cloudinary files. Never throws: a failed clean-up must not break the admin action. */
const deleteByUrl = async (url?: string | null): Promise<boolean> => {
    const parsed = parseOwnUrl(url);
    if (!parsed) return false;
    try {
        const result = await cloudinary.uploader.destroy(parsed.publicId, { resource_type: parsed.resourceType, invalidate: true });
        return result?.result === 'ok';
    } catch (error) {
        console.error('Cloudinary clean-up failed for', parsed.publicId, error);
        return false;
    }
};

export const CloudinaryHelper = {
    uploadFile,
    upload,
    parseOwnUrl,
    deleteByUrl
};