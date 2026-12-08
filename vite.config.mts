
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
    define: {
        'process.env.NODE_ENV': JSON.stringify(mode),
    },
    test: {
        globals: true,
        environment: 'jsdom',
    },
}));
