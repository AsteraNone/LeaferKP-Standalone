import { defineConfig } from 'vite';
import { createHtmlPlugin } from 'vite-plugin-html';
import { readFileSync } from 'node:fs';
import languageListPlugin from './language-list.js';

// version.properties (repo root) is the single source of truth for versions and repo names
function readProps() {
    const props = {};
    try {
        const text = readFileSync(new URL('../version.properties', import.meta.url), 'utf8');
        for (const line of text.split('\n')) {
            const m = line.match(/^\s*([\w.-]+)\s*=\s*"?([^"#]*)"?\s*$/);
            if (m) props[m[1]] = m[2].trim();
        }
    } catch (e) { /* defaults below */ }
    return props;
}
const props = readProps();

// build.sh resolves the versions automatically (git tag, latest Leafer KernelPatch release) and passes them in
// as environment variables. version.properties is only the fallback for local builds.
const env = process.env;
const kpRepo = env.LEAFER_KP_REPO || props['leafer-kp-repo'] || 'AsteraNone/LeaferKernelPatch';
const saRepo = env.LEAFER_SA_REPO || (kpRepo.split('/')[0] + '/LeaferKP-Standalone');

export default defineConfig({
    base: './',
    build: {
        outDir: '../module/webroot',
        chunkSizeWarningLimit: 900, // both interface styles are bundled
    },
    define: {
        __LEAFER_SA_VERSION__: JSON.stringify(env.LEAFER_SA_VERSION || props['module-version'] || '0.0.1'),
        __LEAFER_KP_VERSION__: JSON.stringify(env.LEAFER_KP_VERSION || props['kernelpatch-version'] || '0.14.0'),
        __LEAFER_KP_REPO__: JSON.stringify(kpRepo),
        __LEAFER_SA_REPO__: JSON.stringify(saRepo),
    },
    plugins: [
        languageListPlugin(),
        createHtmlPlugin({
            minify: true
        })
    ]
});
