import prisma from './prisma';
import { CloudinaryHelper } from '../helpers/uploadHelper';

/**
 * Removes an old image from Cloudinary once nothing in the database uses it any more
 * (a picture can be shared, e.g. the same file on a category and an announcement).
 * Only our own Cloudinary files are concerned; errors are logged, never thrown.
 */
export const deleteImageIfUnused = async (url?: string | null): Promise<void> => {
    if (!url || !CloudinaryHelper.parseOwnUrl(url)) return;
    try {
        const [categories, announcements, products, services, blogs, users] = await Promise.all([
            prisma.productCategory.count({ where: { image: url } }),
            prisma.announcement.count({ where: { image: url } }),
            prisma.product.count({ where: { images: { has: url } } }),
            prisma.service.count({ where: { img: url } }),
            prisma.blogs.count({ where: { img: url } }),
            prisma.user.count({ where: { profileImg: url } }),
        ]);
        if (categories + announcements + products + services + blogs + users > 0) return;
        await CloudinaryHelper.deleteByUrl(url);
    } catch (error) {
        console.error('Image clean-up skipped for', url, error);
    }
};
