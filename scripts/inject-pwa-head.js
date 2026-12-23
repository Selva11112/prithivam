const fs = require('fs');
const path = require('path');

const distHtmlPath = path.join(__dirname, '..', 'dist', 'index.html');
let html = fs.readFileSync(distHtmlPath, 'utf8');

const pwaHead = `
    <title>Prithivam · Prithivishree &amp; Selvamannan</title>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Prithivam" />
    <meta name="theme-color" content="#0A0A0F" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.json" />
    <style>
      html, body, #root {
        margin: 0;
        padding: 0;
        width: 100%;
        max-width: 100vw;
        height: 100dvh;
        min-height: 100dvh;
        background-color: #050508;
        display: flex;
        flex-direction: column;
        overflow-x: hidden;
        overflow-y: hidden;
      }
      html, body {
        overscroll-behavior-y: none;
        -webkit-tap-highlight-color: transparent;
      }
      input, select, textarea {
        font-size: 16px !important;
        max-width: 100%;
        box-sizing: border-box;
        min-width: 0;
      }
    </style>`;

// Replace default viewport meta and title so there's no duplicate
html = html.replace(/<meta name="viewport"[^>]*>/i, '');
html = html.replace(/<title>[^<]*<\/title>/i, '');

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `${pwaHead}\n  </head>`);
}

fs.writeFileSync(distHtmlPath, html, 'utf8');
console.log('Injected iOS Safari PWA tags into dist/index.html');
