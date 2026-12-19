import express, { Application, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import { Prisma } from '@prisma/client';
import helmet from 'helmet';
import CookieParser from 'cookie-parser';
import routes from './app/routes';
import httpStatus from 'http-status';
import ApiError from './app/errors/apiError';
import config from './config';

const app: Application = express();

// Render puts one proxy in front of the app: use its X-Forwarded-For to get the visitor's IP (rate limiting).
app.set('trust proxy', 1);

// Security headers (no X-Powered-By, nosniff, HSTS, frame denial...). Files in /public stay loadable by the site.
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Only the site may call the API from a browser. Extra origins: CORS_ORIGINS="https://a.com,https://b.com".
// Requests without an Origin header (server-side fetch, health pings) are not affected.
const allowedOrigins = new Set([
    'https://done-tech.vercel.app',
    'http://localhost:3000',
    ...(process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean),
]);
app.use(cors({
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
}));
app.use(CookieParser());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Keep-alive ping for the Render free plan (no database access). See KEEP-ALIVE.md before removing.
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ ok: true });
});

app.use('/api/v1', routes);

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof ApiError) {
        res.status(err.statusCode).json({ sucess: false, message: err.message })
    } else if (err instanceof Prisma.PrismaClientKnownRequestError && (err.code === 'P2025' || err.code === 'P2002')) {
        // Record not found (update/delete on an unknown id) or duplicate unique value: client errors, not server errors.
        const notFound = err.code === 'P2025';
        res.status(notFound ? httpStatus.NOT_FOUND : httpStatus.CONFLICT)
            .json({ sucess: false, message: notFound ? 'Élément introuvable' : 'Cette valeur existe déjà' })
    } else if (err instanceof multer.MulterError) {
        // Upload rejected by the limits in uploadHelper (too big, too many files...).
        const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image trop lourde (5 Mo maximum)' : 'Fichier refusé';
        res.status(httpStatus.BAD_REQUEST).json({ sucess: false, message })
    } else {
        console.error(`[${req.method} ${req.originalUrl}]`, err);
        res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: 'Something Went Wrong',
            errorMessages: [
                {
                    path: req.originalUrl,
                    message: config.env === 'development' && err instanceof Error ? err.message : 'Internal server error'
                }
            ]
        });
    }
})

app.use((req: Request, res: Response) => {
    res.status(httpStatus.NOT_FOUND).json({
        success: false,
        message: 'Api not found',
        errorMessages: [{ path: req.originalUrl, message: 'Api not found' }]
    });
})

export default app;