const fs = require('fs');
const path = require('path');
const MarkdownIt = require('markdown-it');
const puppeteer = require('puppeteer');

(async () => {
  const mdPath = path.resolve(__dirname, '../docs/departments-and-features.md');
  const outPdf = path.resolve(__dirname, '../docs/departments-and-features.pdf');

  if (!fs.existsSync(mdPath)) {
    console.error('Markdown file not found:', mdPath);
    process.exit(1);
  }

  const md = fs.readFileSync(mdPath, 'utf8');
  const mdIt = new MarkdownIt({ html: true });
  const body = mdIt.render(md);

  const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>Departments and Features</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; color:#111; margin: 28px; }
        h1,h2 { color: #0b1b2b }
        ul { margin-bottom: 10px }
        pre { background:#f6f8fa; padding:8px }
      </style>
    </head>
    <body>
      ${body}
    </body>
  </html>`;

  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });
  await page.emulateMediaType('screen');
  await page.pdf({ path: outPdf, format: 'A4', printBackground: true });
  await browser.close();
  console.log('PDF written to', outPdf);
})();
