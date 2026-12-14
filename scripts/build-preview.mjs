// Development only. Rendering performs no network requests.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
try {
  const { marked } = await import('marked');
  const markdown = await readFile(new URL('README.md', root), 'utf8');
  const localHtml = marked.parse(markdown, { gfm: true });
  const html = process.argv[2]
    ? await readFile(process.argv[2], 'utf8')
    : localHtml;
  // Conservative project policy, not GitHub's full HTML allowlist.
  if (/<(?:script|style|iframe|table|div|section)\b|\s(?:style|on\w+|align)=/i.test(localHtml)) {
    throw Error('README violates the project layout/safety policy');
  }
  await mkdir(new URL('preview/', root), { recursive: true });
  const document = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="../">
<title>iNJiR · README preview</title>
<style>
  :root { color-scheme:light; --bg:#fff; --text:#1f2328; --line:#d1d9e0; --link:#0969da }
  @media(prefers-color-scheme:dark) {
    :root { color-scheme:dark; --bg:#0d1117; --text:#e6edf3; --line:#30363d; --link:#4493f8 }
  }
  * { box-sizing:border-box }
  body { margin:24px auto; width:min(928px, calc(100% - 32px)); background:var(--bg); color:var(--text);
    font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif }
  main { padding:24px; border:1px solid var(--line); border-radius:6px; overflow-wrap:break-word }
  main > :first-child { margin-top:0 }
  main > :last-child { margin-bottom:0 }
  p { margin:0 0 16px }
  h1,h2,h3 { font-weight:600; line-height:1.25; margin:24px 0 16px }
  h1 { font-size:32px }
  h2 { font-size:24px }
  h1,h2 { padding-bottom:.3em; border-bottom:1px solid var(--line) }
  h3 { font-size:20px }
  a { color:var(--link); text-decoration:none }
  a:hover { text-decoration:underline }
  a:focus-visible { outline:2px solid var(--link); outline-offset:2px }
  img { max-width:100%; height:auto; vertical-align:middle }
  /* Match GitHub's legacy align attribute, without inventing responsive floats. */
  img[align=right] { float:right }
  @media(max-width:760px) { body { margin:16px auto } main { padding:16px } }
</style>
<!-- Generated from README.md by scripts/build-preview.mjs using Marked.
     Local approximation of GitHub styling, not a GitHub sanitizer certification. -->
<main class="markdown-body">
${html}</main>
</html>
`;
  await writeFile(new URL('preview/index.html', root), document);
  await writeFile(new URL('preview/desktop.html', root), document
  .replace('<main class="markdown-body">', `<header class="site-header">GitHub profile · local composition study</header>
<div class="profile-layout"><aside>
<div class="avatar-placeholder" aria-label="Neutral avatar placeholder"></div>
<h1>iNJiR</h1><p>KUMKBUT</p><p class="placeholder-note">Avatar and account details omitted</p>
</aside><div><nav>Overview</nav><main class="markdown-body">`)
  .replace('</main>', '</main></div></div>')
  .replace('</style>', `
  body { width:min(1216px, calc(100% - 64px)); margin:0 auto 32px }
  .site-header { padding:24px 0; border-bottom:1px solid var(--line); margin-bottom:32px }
  .profile-layout { display:grid; grid-template-columns:280px minmax(0,1fr); gap:24px }
  aside h1 { border:0; margin-bottom:4px; font-size:26px }
  .avatar-placeholder { width:240px; height:240px; border-radius:50%; background:var(--line) }
  .placeholder-note { color:var(--text); font-size:14px }
  nav { padding:0 0 16px; margin-bottom:16px; border-bottom:1px solid var(--line) }
  @media(max-width:760px) { .profile-layout { display:block } aside { margin-bottom:24px } }
  </style>`));
  console.log('Built offline previews: preview/index.html, preview/desktop.html');
} catch (error) {
  console.error(`Preview build failed: ${error.message}`);
  process.exitCode = 1;
}
