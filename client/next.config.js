/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV === 'development';

// Origin of the API the browser calls (same fallback as src/helpers/config/envConfig.ts).
const apiOrigin = (() => {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_API_BASE_URL ||
        (isDev ? 'http://localhost:5051/api/v1' : 'https://fix-my-phone-backend.vercel.app/api/v1')
    ).origin;
  } catch {
    return '';
  }
})();

// 'unsafe-inline' scripts: Next 13 inlines its bootstrap scripts (a nonce would disable static pages/ISR).
// 'unsafe-inline' styles: Ant Design injects its styles at runtime.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://accounts.google.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} https://accounts.google.com${isDev ? ' ws: http://localhost:*' : ''}`,
  'frame-src https://www.google.com https://maps.google.com https://accounts.google.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  // Google sign-in opens a popup that must be able to talk back to the page.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
];


module.exports = {
    distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
    poweredByHeader: false,
    async headers() {
      return [{ source: '/:path*', headers: securityHeaders }];
    },
    images: {
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'res.cloudinary.com',
          port: '',
          pathname: '**',
        },
        {
          protocol: 'https',
          hostname: 'images.unsplash.com',
          port: '',
          pathname: '**',
        },
        {
          protocol: 'https',
          hostname: 'lh3.googleusercontent.com',
          port: '',
          pathname: '**',
        },
      ],
    },
  }

// res.cloudinary.com
// images.unsplash.com