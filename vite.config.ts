import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
    base: '/resource-island/',
    // 站点资源：resources/library/** 会被拷到根目录下的 /library/**
    publicDir: 'resources',
    plugins: [react()],
    css: {
        modules: {
            generateScopedName: 'animal-[local]-[hash:base64:5]',
            localsConvention: 'camelCase',
        },
    },
    build: {
        outDir: 'dist-site',
        rollupOptions: {
            input: {
                main: 'index.html',
            },
            output: {
                manualChunks: {
                    vendor: ['react', 'react-dom'],
                },
            },
        },
        assetsInlineLimit: 4096,
    },
});
