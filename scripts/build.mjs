import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const domain = 'tejaswigowda.com';
if (existsSync('CNAME') && readFileSync('CNAME', 'utf8').trim() !== domain) {
  throw new Error('CNAME names a different domain; refusing to overwrite it');
}

execFileSync(process.execPath, ['node_modules/blog-webcli/cli/blog.js', 'build', '.'], { stdio: 'inherit' });
writeFileSync('CNAME', `${domain}\n`);

for (const file of ['index.html', 'home/index.html', 'projects/index.html']) {
  const html = readFileSync(file, 'utf8');
  const cleaned = html
    .replace(/<link rel="stylesheet" href="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome\/[^"]+"[^>]*>\n?/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '');
  if (/<script\b/i.test(cleaned)) throw new Error(`${file}: unexpected script`);
  writeFileSync(file, cleaned);
}

execFileSync(process.execPath, ['scripts/check.mjs'], { stdio: 'inherit' });
