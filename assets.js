import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { Resvg } from '@resvg/resvg-js';

export function appAssets() {
  const folder = resolve('.static');
  const { date, usd } = JSON.parse(
    readFileSync('node_modules/@fawazahmed0/currency-api/v1/currencies/usd.json'),
  );
  const rates = { date, usd: { uah: usd.uah, eur: usd.eur, btc: usd.btc, xau: usd.xau } };
  return {
    name: 'investiq-assets',
    resolveId(id) {
      if (id === 'virtual:rates') return '\0virtual:rates';
    },
    load(id) {
      if (id === '\0virtual:rates') return 'export default ' + JSON.stringify(rates);
    },
    configResolved() {
      const file = (path) => resolve(folder, path);
      mkdirSync(file('reader'), { recursive: true });
      const copy = (src, to) => copyFileSync('node_modules/' + src, file(to));
      for (const lang of ['eng', 'ukr', 'deu'])
        copy(
          '@tesseract.js-data/' + lang + '/4.0.0_best_int/' + lang + '.traineddata.gz',
          'reader/' + lang + '.traineddata.gz',
        );
      copy('tesseract.js/dist/worker.min.js', 'reader/worker.min.js');
      for (const name of readdirSync('node_modules/tesseract.js-core').filter((n) =>
        n.endsWith('lstm.wasm.js'),
      ))
        copy('tesseract.js-core/' + name, 'reader/' + name);
      copy('@expo-google-fonts/roboto/400Regular/Roboto_400Regular.ttf', 'report.ttf');
      copy('@expo-google-fonts/roboto/LICENSE_FONT', 'font-license.txt');
      const source = readFileSync('src/images/app.svg', 'utf8');
      for (const size of [192, 512]) {
        const png = new Resvg(source, { fitTo: { mode: 'width', value: size } })
          .render()
          .asPng();
        writeFileSync(file('icon' + size + '.png'), png);
      }
      copyFileSync('src/app.webmanifest', file('app.webmanifest'));
    },
    writeBundle({ dir }) {
      const files = [
        './',
        './index.html',
        './app.webmanifest',
        './icon192.png',
        './icon512.png',
        ...readdirSync(resolve(dir, 'assets'))
          .filter(
            (n) =>
              n.endsWith('.css') ||
              n.endsWith('.svg') ||
              /^(?:index|site|firebase|google|Panel|Tools|Planner|Portfolio|Assistant|Extras)-.+\.js$/.test(
                n,
              ) ||
              /-(latin|cyrillic)-wght-/.test(n),
          )
          .map((n) => './assets/' + n),
      ];
      const sw = readFileSync('src/worker.js', 'utf8');
      const version = createHash('sha256')
        .update(sw)
        .update(files.join('|'))
        .update(readFileSync(resolve(dir, 'index.html')))
        .digest('hex')
        .slice(0, 14);
      writeFileSync(
        resolve(dir, 'sw.js'),
        sw
          .replace("'VERSION'", JSON.stringify(version))
          .replace('PRECACHE_FILES', JSON.stringify(files)),
      );
    },
  };
}
