import { Platform } from 'react-native';

export interface MarketQuote {
  symbol: string;
  price: number;
  prevClose: number;
  dayChange: number;
  dayChangePct: number;
  sparkline: number[];
  isLive: boolean;
  updatedAt: string;
}

export const REFERENCE_QUOTES: Record<string, Omit<MarketQuote, 'isLive' | 'updatedAt'>> = {
  '^NSEI': {
    symbol: '^NSEI',
    price: 24180.5,
    prevClose: 24112.2,
    dayChange: 68.3,
    dayChangePct: 0.28,
    sparkline: [23980, 24040, 24090, 24112.2, 24180.5],
  },
  '^BSESN': {
    symbol: '^BSESN',
    price: 79842.1,
    prevClose: 79630.4,
    dayChange: 211.7,
    dayChangePct: 0.27,
    sparkline: [79210, 79410, 79580, 79630.4, 79842.1],
  },
  'NIFTYIETF.NS': {
    symbol: 'NIFTYIETF.NS',
    price: 288.07,
    prevClose: 288.96,
    dayChange: -0.89,
    dayChangePct: -0.31,
    sparkline: [286.4, 287.8, 289.1, 288.96, 288.07],
  },
  'MID150BEES.NS': {
    symbol: 'MID150BEES.NS',
    price: 232.15,
    prevClose: 232.45,
    dayChange: -0.3,
    dayChangePct: -0.13,
    sparkline: [230.2, 231.5, 232.9, 232.45, 232.15],
  },
  'TATAGOLD.NS': {
    symbol: 'TATAGOLD.NS',
    price: 78.42,
    prevClose: 77.9,
    dayChange: 0.52,
    dayChangePct: 0.67,
    sparkline: [77.1, 77.4, 77.7, 77.9, 78.42],
  },
  'TATSILV.NS': {
    symbol: 'TATSILV.NS',
    price: 91.2,
    prevClose: 90.45,
    dayChange: 0.75,
    dayChangePct: 0.83,
    sparkline: [89.5, 90.1, 90.3, 90.45, 91.2],
  },
  'NIFTYBEES.NS': {
    symbol: 'NIFTYBEES.NS',
    price: 268.9,
    prevClose: 268.1,
    dayChange: 0.8,
    dayChangePct: 0.3,
    sparkline: [266.8, 267.4, 267.9, 268.1, 268.9],
  },
};

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createTimeoutSignal(ms: number, externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

export async function fetchLiveQuote(
  symbol: string,
  cachedPrice?: number,
  cachedPrevClose?: number,
  externalSignal?: AbortSignal
): Promise<MarketQuote> {
  const cleanSymbol = symbol.trim();
  const isMfCode = /^\d{5,7}$/.test(cleanSymbol);
  const { signal, cleanup } = createTimeoutSignal(4500, externalSignal);

  try {
    let data: any = null;

    if (isMfCode) {
      const res = await fetch(`https://api.mfapi.in/mf/${cleanSymbol}`, { signal });
      if (res.ok) {
        const mfJson = await res.json();
        const latest = mfJson?.data?.[0];
        const prev = mfJson?.data?.[1];
        const price = parseFloat(latest?.nav || '0');
        const prevClose = parseFloat(prev?.nav || String(price));
        const sparkline = (mfJson?.data || [])
          .slice(0, 5)
          .map((d: { nav: string }) => parseFloat(d.nav))
          .filter((n: number) => !isNaN(n))
          .reverse();
        if (price > 0) {
          data = {
            price,
            prevClose,
            dayChange: Number((price - prevClose).toFixed(2)),
            dayChangePct:
              prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0,
            sparkline: sparkline.length >= 2 ? sparkline : [prevClose, price],
          };
        }
      }
    } else if (Platform.OS === 'web') {
      const res = await fetch(`/api/quote?symbol=${encodeURIComponent(cleanSymbol)}`, {
        signal,
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        if (typeof json?.price === 'number' && json.price > 0) {
          data = json;
        }
      }
    } else {
      const res = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
          cleanSymbol
        )}?interval=1d&range=5d`,
        { signal }
      );
      if (res.ok) {
        const yJson = await res.json();
        const result = yJson?.chart?.result?.[0];
        const meta = result?.meta;
        const closes: number[] = (result?.indicators?.quote?.[0]?.close || []).filter(
          (n: any) => typeof n === 'number' && !isNaN(n)
        );
        const price = Number(meta?.regularMarketPrice ?? closes[closes.length - 1] ?? 0);
        const prevClose = Number(meta?.chartPreviousClose ?? meta?.previousClose ?? price);
        if (price > 0) {
          data = {
            price,
            prevClose,
            dayChange: Number((price - prevClose).toFixed(2)),
            dayChangePct:
              prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0,
            sparkline: closes.length >= 2 ? closes : [prevClose, price],
          };
        }
      }
    }

    if (data) {
      return {
        symbol: cleanSymbol,
        price: data.price,
        prevClose: data.prevClose,
        dayChange: data.dayChange,
        dayChangePct: data.dayChangePct,
        sparkline: data.sparkline,
        isLive: true,
        updatedAt: nowTimeLabel(),
      };
    }
  } catch {
    // Graceful fallback to cached/reference price
  } finally {
    cleanup();
  }

  const ref = REFERENCE_QUOTES[cleanSymbol];
  const fallbackPrice = cachedPrice && cachedPrice > 0 ? cachedPrice : ref?.price ?? 100;
  const fallbackPrev = cachedPrevClose && cachedPrevClose > 0 ? cachedPrevClose : ref?.prevClose ?? fallbackPrice;
  const dayChange = Number((fallbackPrice - fallbackPrev).toFixed(2));
  const dayChangePct =
    fallbackPrev > 0 ? Number((((fallbackPrice - fallbackPrev) / fallbackPrev) * 100).toFixed(2)) : 0;

  return {
    symbol: cleanSymbol,
    price: fallbackPrice,
    prevClose: fallbackPrev,
    dayChange,
    dayChangePct,
    sparkline: ref?.sparkline ?? [fallbackPrev, fallbackPrice],
    isLive: false,
    updatedAt: nowTimeLabel(),
  };
}
