// Pack the production client, its worker and local assets for offline play.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync('dist' + path, 'utf8')
let html = read('/index.html')
const data = (url, mime) => 'data:' + mime + ';base64,' + readFileSync('dist' + url).toString('base64')
html = html.replace(
  /<link rel="icon" href="\/rc.svg"\s*\/?>/,
  '<link rel="icon" href="' + data('/rc.svg', 'image/svg+xml') + '">',
)
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)">/, (_, path) => {
  const css = read(path).replace(
    /url\((\/[^)]+)\)/g,
    (_, url) =>
      'url(' +
      data(
        url,
        url.endsWith('.webp') ? 'image/webp' : url.endsWith('woff2') ? 'font/woff2' : 'font/woff',
      ) +
      ')',
  )
  return '<style>' + css + '</style>'
})
html = html.replace(/<script type="module"[^>]*src="([^"]+)"><\/script>/, (_, path) => {
  const code = read(path).replace(
    /new URL\(.(\/assets\/worker-[\w-]+\.js).,[^)]*\)/,
    (_, worker) =>
      'URL.createObjectURL(new Blob([' + JSON.stringify(read(worker)) + '],{type:"text/javascript"}))',
  )
  if (!code.includes('new Worker(URL.createObjectURL')) throw Error('Missing embedded worker')
  return '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script>'
})
if (html.includes('src="/assets/') || html.includes('url(/')) throw Error('External assets')
const deps = [
  'us-atlas',
  'd3-geo',
  'react',
  'react-dom',
  'lucide-react',
  'idb-keyval',
  'topojson-client',
  'scheduler',
  'd3-array',
  'internmap',
  '@fontsource-variable/inter',
  '@fontsource/barlow-condensed',
]
const notices = deps
  .map((d) => {
    const license = 'node_modules/' + d + (d === 'idb-keyval' ? '/LICENCE' : '/LICENSE')
    return d + '\n' + readFileSync(license, 'utf8')
  })
  .join('\n\n')
html = html.replace(
  '</body>',
  () =>
    '<template id="notices"><pre>Third-party notices\n' +
    notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</pre></template></body>',
)
writeFileSync('dist/Recruiting-Coordinator.html', html)
