import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import dts from 'vite-plugin-dts';
import { viteStaticCopy } from 'vite-plugin-static-copy';

// Plugin to handle "use client" directives for Next.js compatibility
const handleUseClient = (): Plugin => ({
  name: 'handle-use-client',
  transform(code, id) {
    // Remove "use client" from individual source files to avoid warnings during build
    if (id.endsWith('.tsx') || id.endsWith('.ts')) {
      const cleaned = code.replace(/^["']use client["'];?\s*\n?/gm, '');
      if (cleaned !== code) {
        return {
          code: cleaned,
          map: null,
        };
      }
    }
  },
  // Removed generateBundle - we don't add "use client" to the bundle
  // This allows Next.js apps to use server components without the directive
  // and client components can be imported in files with "use client" directive
});

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'classic',
    }),
    handleUseClient(),
    dts({
      insertTypesEntry: true,
      entryRoot: 'src/lib',
      include: ['src/lib/**/*'],
      exclude: ['src/lib/**/*.test.*', 'src/lib/**/*.spec.*'],
      // Without this, the jsx-runtime alias below is rewritten into the .d.ts files
      // as './react/jsx-runtime.js', a path that does not exist in dist.
      aliasesExclude: ['react/jsx-runtime'],
    }),
    viteStaticCopy({
      targets: [
        {
          src: 'src/lib/forms/styles/react-datepicker.css',
          dest: 'styles'
        }
      ]
    })
  ],
  resolve: {
    alias: {
      'react/jsx-runtime': 'react/jsx-runtime.js',
      '@assemble-inc/hooks': path.resolve(__dirname, '../hooks/src/lib/index.ts'),
    },
  },
  ssr: {
    format: 'esm',
    noExternal: true
  },
  build: {
    ssr: true,
    target: 'modules',
    manifest: true,
    ssrManifest: true,
    sourcemap: true,
    lib: {
      entry: path.resolve(__dirname, 'src/lib/index.ts'),
      name: 'AsmCore',
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: {
        format: 'esm',
        entryFileNames: 'index.js',
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM'
        },
      },
    },
  },
});
