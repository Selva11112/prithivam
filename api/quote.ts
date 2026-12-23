export interface VercelRequest {
  query: Record<string, string | string[] | undefined>;
}

export interface VercelResponse {
  status: (code: number) => VercelResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
  end: () => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');

  const symbolParam = Array.isArray(req.query.symbol)
    ? req.query.symbol[0]
    : req.query.symbol;
  const mfParam = Array.isArray(req.query.mf) ? req.query.mf[0] : req.query.mf;

  try {
    if (mfParam) {
      const mfRes = await fetch(`https://api.mfapi.in/mf/${encodeURIComponent(mfParam)}`);
      if (!mfRes.ok) {
        return res.status(mfRes.status).json({ error: 'MF API failed' });
      }
      const mfJson = await mfRes.json();
      const latest = mfJson?.data?.[0];
      const prev = mfJson?.data?.[1];
      const price = parseFloat(latest?.nav || '0');
      const prevClose = parseFloat(prev?.nav || String(price));
      const sparkline = (mfJson?.data || [])
        .slice(0, 5)
        .map((d: { nav: string }) => parseFloat(d.nav))
        .filter((n: number) => !isNaN(n))
        .reverse();

      return res.status(200).json({
        symbol: mfParam,
        price,
        prevClose,
        dayChange: Number((price - prevClose).toFixed(2)),
        dayChangePct: prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0,
        sparkline,
        currency: 'INR',
      });
    }

    if (!symbolParam) {
      return res.status(400).json({ error: 'Missing symbol or mf query parameter' });
    }

    const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      symbolParam
    )}?interval=1d&range=5d`;

    const yRes = await fetch(yahooUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AureliaPWA/1.0)',
      },
    });

    if (!yRes.ok) {
      return res.status(yRes.status).json({ error: 'Upstream quote error' });
    }

    const yJson = await yRes.json();
    const result = yJson?.chart?.result?.[0];
    const meta = result?.meta;
    const closesRaw: (number | null)[] = result?.indicators?.quote?.[0]?.close || [];
    const sparkline = closesRaw.filter((n): n is number => typeof n === 'number' && !isNaN(n));

    const price = Number(meta?.regularMarketPrice ?? sparkline[sparkline.length - 1] ?? 0);
    const prevClose = Number(meta?.chartPreviousClose ?? meta?.previousClose ?? price);
    const dayChange = Number((price - prevClose).toFixed(2));
    const dayChangePct =
      prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      symbol: symbolParam,
      price,
      prevClose,
      dayChange,
      dayChangePct,
      sparkline: sparkline.length >= 2 ? sparkline : [prevClose, price],
      currency: meta?.currency || 'INR',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Quote fetch failed' });
  }
}
