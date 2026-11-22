const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const tailwind = require('@tailwindcss/postcss');

const cssPath = path.join(__dirname, 'app', 'tailwind.source.css');
const outPath = path.join(__dirname, 'app', 'globals.css');

if (fs.existsSync(cssPath)) {
  const css = fs.readFileSync(cssPath, 'utf8');
  postcss([tailwind])
    .process(css, { from: cssPath })
    .then((res) => {
      fs.writeFileSync(outPath, res.css, 'utf8');
      console.log('[CSS Build] Successfully precompiled Tailwind CSS to globals.css (' + res.css.length + ' bytes)');
    })
    .catch((err) => {
      console.error('[CSS Build Error]', err);
    });
}
