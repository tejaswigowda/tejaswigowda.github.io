import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const files = ['index.html', 'home/index.html', 'projects/index.html'];
const pages = await Promise.all(files.map((file) => readFile(file, 'utf8')));
const home = pages[0];
assert.equal((await readFile('CNAME', 'utf8')).trim(), 'tejaswigowda.com');
assert.match(home, /<link rel="canonical" href="https:\/\/tejaswigowda\.com\/">/);
for (const [i, html] of pages.entries()) {
  assert.doesNotMatch(html, /<script\b/i, `${files[i]} contains a script`);
  assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"[^>]+href="https?:\/\//i, `${files[i]} loads an external stylesheet`);
}

const urls = new Set();
for (const html of pages) {
  for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    const url = match[1].replaceAll('&amp;', '&');
    if (/^https?:\/\//i.test(url)) urls.add(url);
  }
}
const checks = [
  ['https://strataeditor.dev/', 'Strata'],
  ['https://webcli.app/', 'Zero-egress is about your content, not about downloading the application.'],
  ['https://blog.webcli.app/', 'blog'],
  ['https://drop.webcli.app/', 'drop'],
  ['https://raw.githubusercontent.com/tejaswigowda/strata-editor/main/README.md', 'Production mode (default) shows only models that have passed the edit eval matrix.'],
  ['https://raw.githubusercontent.com/tejaswigowda/blog-webCLI/main/README.md', 'No application server or per-site deployment is required.'],
  ['https://raw.githubusercontent.com/tejaswigowda/drop-webCLI/main/README.md', 'This is not storage, a cloud locker, a mailbox, or “AirDrop for the internet.”'],
  ['https://raw.githubusercontent.com/tejaswigowda/chess-webCLI/main/README.md', 'It can only choose from the legal moves, and you confirm before anything is played.'],
  ['https://raw.githubusercontent.com/tejaswigowda/3dom/main/README.md', 'No editor. No framework. No build step required.'],
  ['https://raw.githubusercontent.com/tejaswigowda/only-connect.js/main/README.md', 'No TURN server is deployed by this project.'],
  ['https://raw.githubusercontent.com/tejaswigowda/lyceumshorts.com/main/README.md', "Do not use blog-webCLI's editor to publish this checkout until the migration is redesigned."],
  ['https://lyceumshorts.com/', 'Short films that ship their own source'],
  ['https://raw.githubusercontent.com/tejaswigowda/chess-webCLI/main/package.json', '"version": "0.2.0"'],
  ['https://raw.githubusercontent.com/tejaswigowda/only-connect.js/main/package.json', '"version": "0.1.0"'],
  ['https://github.com/tejaswigowda/3dom/releases/tag/v1.0.0', 'v1.0.0'],
  ['https://search.asu.edu/profile/793113', 'Assistant Professor'],
  ['https://thegameschool.asu.edu/', 'The GAME School'],
];
for (const [url] of checks) urls.add(url);

const responses = new Map(await Promise.all([...urls].map(async (url) => {
  try {
    const { stdout } = await exec('curl', ['--fail', '--silent', '--show-error', '--location', '--max-time', '30', url], { maxBuffer: 8 * 1024 * 1024 });
    return [url, stdout];
  } catch (error) {
    throw new Error(`Could not verify ${url}: ${error.message}`, { cause: error });
  }
})));
for (const [url, text] of checks) {
  assert.ok(responses.get(url).toLowerCase().includes(text.toLowerCase()), `${url}: expected source text not found`);
}
for (const [, quote] of checks.slice(1, 2).concat(checks.slice(4, 11))) {
  const escaped = quote.replaceAll("'", '&#39;');
  assert.ok(pages.some((page) => page.includes(quote) || page.includes(escaped)), `Missing verified boundary: ${quote}`);
}

const profile = responses.get('https://search.asu.edu/profile/793113');
const fall = profile.split('2026 Fall')[1]?.split('2026 Summer')[0];
assert.ok(fall?.includes('AME 551'), 'ASU profile no longer lists AME 551 for Fall 2026');
assert.ok(profile.includes('tejaswi@asu.edu'), 'ASU contact address could not be verified');
assert.ok(Date.now() < Date.parse('2026-12-05T07:00:00Z'), 'Fall 2026 classes have ended; update the teaching section before rebuilding');

for (const url of ['https://arxiv.org/abs/2610.38144', 'https://arxiv.org/abs/2512.22690', 'https://arxiv.org/abs/2503.11981']) {
  const source = responses.get(url);
  const abstract = source.match(/<blockquote class="abstract[^"]*"[^>]*>([\s\S]*?)<\/blockquote>/i)?.[1];
  assert.ok(source.includes('Tejaswi Gowda') && abstract, `${url}: author or abstract missing`);
  assert.doesNotMatch(abstract, /this http URL|\\textbf/i, `${url}: abstract has a rendering artifact`);
}
const webcliPaper = responses.get('https://arxiv.org/html/2608.28950v2');
const webcliAbstract = webcliPaper.match(/<div id="abstract1" class="ltx_abstract">([\s\S]*?)<\/div>/i)?.[1];
assert.ok(webcliPaper.includes('Tejaswi Gowda') && webcliAbstract, 'Web-CLI paper: author or abstract missing');
assert.match(webcliAbstract, /Transformers\.js/);
assert.doesNotMatch(webcliAbstract, /this http URL|\\textbf/i, 'Web-CLI paper: abstract has a rendering artifact');
const martiny = responses.get('https://www.frontiersin.org/journals/environmental-science/articles/10.3389/fenvs.2022.866240/full');
assert.ok(martiny.includes('Tejaswi Gowda') && martiny.includes('MaRTiny') && martiny.includes('10.3389/fenvs.2022.866240'), 'MaRTiny: author, title, or DOI missing');
for (const url of ['https://patents.google.com/patent/US12718553B2/en', 'https://patents.google.com/patent/US8601417B2/en', 'https://patents.google.com/patent/US8181133B2/en']) {
  assert.ok(responses.get(url).includes('Tejaswi Gowda'), `${url}: inventor not found`);
}
console.log(`Verified ${urls.size} public URLs, project boundaries, publications, patents, course, canonical URL, CNAME, and script-free pages.`);
