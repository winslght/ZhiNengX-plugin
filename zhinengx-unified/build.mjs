import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { build, context } from 'esbuild';

const directory = fileURLToPath(new URL('./', import.meta.url));
const defaultOutput = join(directory, 'dist', 'ZhiNengX.user.js');
const devBuildFile = join(directory, 'dev-build.json');
const raw = 'https://raw.githubusercontent.com/winslght/ZhiNengX-plugin';
const versionPattern = '[0-9]+\\.[0-9]+\\.[0-9]+';
const versions = {
    dev: new RegExp(`^${versionPattern}-dev\\.[1-9][0-9]*\\.[1-9][0-9]*$`),
    beta: new RegExp(`^${versionPattern}-beta\\.[1-9][0-9]*$`),
    stable: new RegExp(`^${versionPattern}$`)
};

function userscriptHeader(channel, version) {
    const stable = channel === 'stable';
    const name = channel === 'dev' ? '[DEV] 知能行考研数学-增强插件' : '知能行考研数学-增强插件';
    const fields = [
        ['name', name],
        ['namespace', 'http://tampermonkey.net/'],
        ['version', version],
        ['description', '知能行视觉美化、答题快捷键、题目与解析复制、诊断报告导出与数据图表'],
        ['author', 'winslght'],
        ['license', 'MIT'],
        ['icon', `${raw}/main/icon.png`],
        ['match', '*://*.bestzixue.com/*'],
        ['match', '*://*.zhinengxing.com/*'],
        ['run-at', 'document-start'],
        ['grant', 'none']
    ];
    if (channel !== 'dev') {
        const url = `${raw}/${stable ? 'main' : 'beta'}/zhinengx-unified/ZhiNengX.user.js`;
        fields.push(['updateURL', url], ['downloadURL', url]);
    }
    return [
        '// ==UserScript==',
        ...fields.map(([key, value]) => `// @${key.padEnd(13)} ${value}`),
        '// ==/UserScript=='
    ].join('\n');
}

async function loadMetadata(channel, version) {
    const dev = channel === 'dev' ? JSON.parse(await readFile(devBuildFile, 'utf8')) : null;
    const buildVersion = dev?.version ?? version;
    if ((dev && version !== undefined) || typeof buildVersion !== 'string' || !versions[channel].test(buildVersion)) {
        throw new Error(`Invalid version for the ${channel} channel: ${version ?? buildVersion}`);
    }
    if (dev && !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(dev.modifiedAt)) {
        throw new Error('Invalid DEV build timestamp');
    }
    return { dev, header: userscriptHeader(channel, buildVersion) };
}

async function writeUserscript({ path, contents }) {
    await mkdir(dirname(path), { recursive: true });
    const temporary = `${path}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporary, contents);
        await rename(temporary, path);
    } finally {
        await rm(temporary, { force: true });
    }
}

function buildOptions({ channel = 'dev', version, outfile = defaultOutput, write = false } = {}) {
    if (!Object.hasOwn(versions, channel)) throw new Error(`Unknown channel: ${channel}`);
    let header;
    return {
        absWorkingDir: directory,
        entryPoints: ['src/index.js'],
        outfile,
        bundle: true,
        platform: 'browser',
        format: 'iife',
        splitting: false,
        minify: false,
        charset: 'utf8',
        legalComments: 'inline',
        write: false,
        metafile: true,
        plugins: [{
            name: 'single-userscript',
            setup(builder) {
                builder.onResolve({ filter: /^znx:build$/ }, ({ path }) => ({ path, namespace: 'build-metadata' }));
                builder.onLoad({ filter: /.*/, namespace: 'build-metadata' }, async () => {
                    const watchFiles = channel === 'dev' ? [devBuildFile] : [];
                    try {
                        const metadata = await loadMetadata(channel, version);
                        header = metadata.header;
                        return { contents: `export default ${JSON.stringify(metadata.dev)};`, watchFiles };
                    } catch (error) {
                        return { errors: [{ text: error.message }], watchFiles };
                    }
                });
                builder.onEnd(async result => {
                    if (result.errors.length) return;
                    const files = Object.entries(result.metafile.outputs);
                    if (files.length !== 1 || !files[0][0].endsWith('.user.js') || files[0][1].imports.length) {
                        return { errors: [{ text: 'Expected a single .user.js with all local modules inlined' }] };
                    }
                    const [script] = result.outputFiles;
                    script.contents = Buffer.concat([Buffer.from(header + '\n'), script.contents]);
                    if (write) await writeUserscript(script);
                });
            }
        }]
    };
}

export async function buildUserscript(options) {
    return build(buildOptions(options));
}

async function main() {
    const { values } = parseArgs({
        options: {
            channel: { type: 'string' },
            version: { type: 'string' },
            outfile: { type: 'string' },
            watch: { type: 'boolean' }
        }
    });
    const { watch, ...options } = values;
    const output = options.outfile ? resolve(options.outfile) : defaultOutput;
    const config = buildOptions({ ...options, outfile: output, write: true });
    if (watch) {
        const watcher = await context(config);
        await watcher.watch();
        console.log(`Watching Unified modules → ${output}`);
    } else {
        await build(config);
        console.log(`Built ${output}`);
    }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    main().catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
