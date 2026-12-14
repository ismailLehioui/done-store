import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

const DatabaseURL = process.env.NODE_ENV === 'development' ? process.env.DATABASE_URL : process.env.DATABASE_PROD_URL

export default {
    env: process.env.NODE_ENV,
    database: DatabaseURL,
    port: process.env.PORT,
    jwt_secret: process.env.JWT_SECRET,
    jwt_expiredIn: process.env.JWT_EXPIRED_IN,
    jwt_secret_salt: process.env.JWT_SECRET_SALT_ROUND,
    cloudinary: {
        name: process.env.CLOUDINARY_CLOUD_NAME,
        key: process.env.CLOUDINARY_API_KEY,
        secret: process.env.CLOUDINARY_API_SECRET
    },
    stripe:{
        publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
        secretKey: process.env.STRIPE_SECRET_KEY
    },
    google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET
    }
}