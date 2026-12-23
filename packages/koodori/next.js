import path from 'node:path';
import { fileURLToPath } from 'node:url';

const loader = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dev', 'loader.cjs');

/** A project can already have a rule for the same files. Loaders run from the last to the first, and the marks have to come first. */
function withLoader(own, item) {
  if (!own) return { loaders: [item] };
  if (!Array.isArray(own)) return { ...own, loaders: [...own.loaders ?? [], item] };
  // A list holds either loaders or whole rules.
  return own.some(entry => entry?.loaders) ? [...own, { loaders: [item] }] : [...own, item];
}

/** Marks JSX and opens the edit endpoint in `next dev`. A production build gets the original config. */
export function withKoodori(nextConfig = {}, { sources = ['src'] } = {}) {
  return async (phase, context) => {
    const config = typeof nextConfig === 'function' ? await nextConfig(phase, context) : nextConfig;
    if (phase !== 'phase-development-server') return config;
    // Loaded here, so `next build` and `next start` never read the editor or TypeScript.
    const { startEditServer } = await import('./dev/edit-server.js');
    const root = process.cwd();
    const port = await startEditServer({ root, sources });
    const options = { root };
    return {
      ...config,
      async rewrites() {
        const own = await config.rewrites?.() ?? [];
        // Always at the root, wherever the app itself is served.
        const edit = { source: '/__koodori', destination: `http://127.0.0.1:${port}/`, basePath: false };
        return Array.isArray(own) ? { beforeFiles: [edit], afterFiles: own, fallback: [] } : { ...own, beforeFiles: [edit, ...own.beforeFiles ?? []] };
      },
      // Named by package, because Turbopack does not read absolute Windows paths.
      turbopack: {
        ...config.turbopack,
        rules: {
          ...config.turbopack?.rules,
          ...Object.fromEntries(sources.flatMap(source => ['tsx', 'jsx'].map(type => [`./${source}/**/*.${type}`, withLoader(config.turbopack?.rules?.[`./${source}/**/*.${type}`], { loader: 'koodori/loader', options })]))),
        },
      },
      webpack(webpackConfig, context) {
        const result = config.webpack?.(webpackConfig, context) ?? webpackConfig;
        result.module.rules.unshift({ test: /\.[jt]sx$/, include: sources.map(source => path.resolve(root, source)), enforce: 'pre', use: [{ loader, options }] });
        return result;
      },
    };
  };
}
