# Personal homepage

The sources are `blog.json` and `pages/`. The existing portfolio remains under `docs/`.

Run `npm ci --omit=dev` and `npm run build` to generate the site with the pinned blog-webCLI version. The build preserves `CNAME`, removes generated scripts and the external icon stylesheet, and checks outbound links, project boundaries, publication abstracts, patent records, and the current course. It fails when a source cannot be verified or the listed term has ended; update the content and checks before publishing.

The browser editor can edit the Markdown and settings, but its own publish action does not run this repository's post-processing or checks. Rebuild and verify with `npm run build` before publishing generated files. The GitHub Actions check detects unprocessed output but does not prevent GitHub Pages from serving a direct commit to its configured branch.
