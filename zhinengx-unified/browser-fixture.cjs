const { buildSync } = require('esbuild');

function bundleFixture(contents) {
    const { outputFiles } = buildSync({
        stdin: { contents, resolveDir: __dirname },
        bundle: true,
        format: 'iife',
        write: false
    });
    return outputFiles[0].text;
}

module.exports = { bundleFixture };
