import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <title>Prithivam · Prithivishree &amp; Selvamannan</title>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover"
        />

        {/* iOS Safari PWA Meta Tags */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Prithivam" />
        <meta name="theme-color" content="#0A0A0F" />

        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />

        <ScrollViewStyleReset />

        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root {
                margin: 0;
                padding: 0;
                width: 100%;
                height: 100dvh;
                min-height: 100dvh;
                background-color: #0A0A0F;
                display: flex;
                flex-direction: column;
                overflow: hidden;
              }
              html, body {
                overscroll-behavior-y: none;
                -webkit-tap-highlight-color: transparent;
              }
              input, select, textarea {
                font-size: 16px;
                max-width: 100%;
                box-sizing: border-box;
                min-width: 0;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
