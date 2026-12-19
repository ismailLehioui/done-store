import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    test: {
        include: ['src/**/*.test.ts'],
        environment: 'node',
        coverage: {
            provider: 'v8',
            // logic modules; pages and UI components are checked in the browser
            include: ['src/utils/**', 'src/helpers/**', 'src/lib/hydration.ts', 'src/lib/serverApi.ts', 'src/service/**', 'src/redux/slice/shopSlice.ts', 'src/constants/shop.ts'],
            exclude: ['src/utils/fonts.ts'],
            reporter: ['text-summary', 'text'],
        },
    },
});
