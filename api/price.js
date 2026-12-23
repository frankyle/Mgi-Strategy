// api/price.js — current market price for one pair, used to pre-fill the entry box.
//   GET /api/price?pair=XAUUSD  ->  { price, source, at }
// No API key. Indicative prices only; a broker's quote can differ.

const INDICES = { US30: "^DJI", NAS100: "^NDX", US100: "^NDX", SPX500: "^GSPC", US500: "^GSPC" };
const CRYPTO = ["BTC", "ETH", "LTC", "XRP", "SOL"];
const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "AUD", "NZD", "CAD", "CHF"];

function yahooSymbol(pair) {
  if (INDICES[pair]) return INDICES[pair];
  const a = pair.slice(0, 3);
  const b = pair.slice(3);
  if (CRYPTO.includes(a) && b === "USD") return `${a}-USD`;
  if (CURRENCIES.includes(a) && CURRENCIES.includes(b)) return `${pair}=X`;
  return null;
}

async function getJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (MGI-Strategy)", Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Price feed answered ${res.status}`);
  return res.json();
}

async function quote(pair) {
  if (pair === "XAUUSD" || pair === "XAGUSD") {
    const d = await getJson("https://xaus.com/api/v1/spot");
    if (d.stale) throw new Error("Gold price is out of date");
    return { price: pair === "XAUUSD" ? d.spot_usd_oz : d.silver_usd_oz, source: "xaus.com", at: d.price_as_of };
  }
  const symbol = yahooSymbol(pair);
  if (!symbol) return null;
  const d = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1m&range=1d`);
  const meta = d.chart?.result?.[0]?.meta;
  return meta && {
    price: meta.regularMarketPrice,
    source: "Yahoo Finance",
    at: new Date(meta.regularMarketTime * 1000).toISOString(),
  };
}

module.exports = async (req, res) => {
  const pair = String(req.query?.pair || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  try {
    const q = await quote(pair);
    if (!q || !(q.price > 0)) {
      res.status(404).json({ error: "No price for this pair." });
      return;
    }
    res.setHeader("Cache-Control", "s-maxage=15");
    res.status(200).json(q);
  } catch (err) {
    console.error("price:", err.message);
    res.status(502).json({ error: "Could not get the price." });
  }
};
