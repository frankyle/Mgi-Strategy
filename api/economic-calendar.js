// api/economic-calendar.js
//
// Pulls this week's (or next week's) economic calendar straight from Forex
// Factory's public JSON feed and hands it to the browser. It has to go through
// the server because the feed doesn't allow browser (CORS) requests.
//
//   GET /api/economic-calendar            -> this week
//   GET /api/economic-calendar?week=next  -> next week
//
// No env vars needed. Forex Factory limits the feed to a few hits per few
// minutes, so the response is cached at Vercel's edge for 15 minutes.

const FEEDS = {
  this: "https://nfs.faireconomy.media/ff_calendar_thisweek.json",
  next: "https://nfs.faireconomy.media/ff_calendar_nextweek.json",
};

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed. Use GET." });
    return;
  }

  const week = req.query?.week === "next" ? "next" : "this";

  try {
    const response = await fetch(FEEDS[week], {
      headers: { "User-Agent": "Mozilla/5.0 (MGI-Strategy calendar)", Accept: "application/json" },
    });

    if (response.status === 429) {
      res.status(429).json({
        error: "Forex Factory is rate-limiting the feed. Wait a few minutes and sync again, or upload a screenshot instead.",
      });
      return;
    }
    if (!response.ok) {
      console.error("Forex Factory feed error:", response.status);
      res.status(502).json({ error: "Forex Factory feed is unavailable right now." });
      return;
    }

    const raw = await response.json();
    if (!Array.isArray(raw)) {
      res.status(502).json({ error: "Unexpected response from Forex Factory." });
      return;
    }

    const events = raw.map((e) => ({
      title: e.title,
      currency: e.country, // the feed calls the currency code "country"
      date: e.date, // ISO string with offset, e.g. 2026-12-10T08:30:00-05:00
      impact: String(e.impact || "").toLowerCase(), // high | medium | low | holiday
      forecast: e.forecast || "",
      previous: e.previous || "",
      actual: e.actual || "",
    }));

    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=3600");
    res.status(200).json({ success: true, week, events });
  } catch (err) {
    console.error("Calendar fetch failed:", err);
    res.status(500).json({ error: "Could not reach Forex Factory." });
  }
};
