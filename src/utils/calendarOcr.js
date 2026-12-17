// calendarOcr.js — reads a Forex Factory calendar screenshot for FREE, in the browser.
//
//  1. Tesseract.js (OCR, runs on your own computer) reads the text: times, currencies, titles, dates.
//  2. The impact is NOT guessed from text. It is read from the colour of the folder icon
//     on each row (red = high, orange = medium, yellow = low), straight from the pixels.
//
// parseCalendarLayout() is a pure function (no browser needed) so it can be tested.

const CODES = ["USD", "EUR", "GBP", "JPY", "AUD", "NZD", "CAD", "CHF", "CNY"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const cx = (w) => (w.x0 + w.x1) / 2;
const cy = (w) => (w.y0 + w.y1) / 2;
const median = (arr, fallback) => {
  if (!arr.length) return fallback;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

function lev(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

// "uUsD" -> "USD" (OCR slips by one letter are forgiven)
function currencyOf(text) {
  const t = String(text).toUpperCase().replace(/[^A-Z]/g, "");
  if (t.length < 3 || t.length > 4) return null;
  let best = null;
  let bestD = 9;
  CODES.forEach((c) => {
    const d = lev(t, c);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  });
  return bestD <= 1 ? best : null;
}

// "4:30pm" -> "16:30", "12:15am" -> "00:15"
function parseTime(text) {
  const m = String(text).trim().match(/^(\d{1,2})[:.](\d{2})\s*([ap])m?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  if (h < 1 || h > 12) return null;
  const mins = Number(m[2]);
  if (mins > 59) return null;
  const pm = m[3].toLowerCase() === "p";
  if (h === 12) h = pm ? 12 : 0;
  else if (pm) h += 12;
  return `${String(h).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

// colour of a folder icon pixel -> "high" | "medium" | "low" | null
function classify(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max < 150 || max === 0 || (max - min) / max < 0.55) return null;
  let h;
  const d = max - min;
  if (max === r) h = 60 * (((g - b) / d) % 6);
  else if (max === g) h = 60 * ((b - r) / d + 2);
  else h = 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  if (h <= 15 || h >= 345) return "high";
  if (h <= 40) return "medium";
  if (h <= 70) return "low";
  return null;
}

const pad = (n) => String(n).padStart(2, "0");

function pickYear(monthIdx, day, today) {
  const [ty] = today.split("-").map(Number);
  const target = new Date(`${today}T12:00:00Z`).getTime();
  let best = ty;
  let bestDiff = Infinity;
  [ty - 1, ty, ty + 1].forEach((y) => {
    const diff = Math.abs(new Date(Date.UTC(y, monthIdx, day, 12)).getTime() - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = y;
    }
  });
  return best;
}

/**
 * words: [{ text, x0, y0, x1, y1 }]   (pixel coordinates of the ORIGINAL screenshot)
 * image: { width, height, data }      (RGBA pixels of the original screenshot)
 * today: "YYYY-MM-DD" (used for the year, and for rows with no date header)
 */
export function parseCalendarLayout({ words, image, today }) {
  const { width, height, data } = image;
  const pixel = (x, y) => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };

  // ---- 1. currency column (3-letter codes line up vertically) ----
  const exact = words.filter((w) => CODES.includes(String(w.text).toUpperCase()));
  const fuzzy = words.filter((w) => currencyOf(w.text));
  const colWords = exact.length >= 2 ? exact : fuzzy;
  if (colWords.length === 0) return [];
  const colCx = median(colWords.map(cx), 0);
  const colX1 = median(colWords.map((w) => w.x1), colCx + 15);
  const colHalf = Math.max(28, median(colWords.map((w) => (w.x1 - w.x0) / 2), 14) + 16);

  // ---- 2. folder icon column: the x with the most red/orange/yellow pixels right of the currencies ----
  const scanFrom = Math.round(colX1 + 8);
  const scanTo = Math.min(width - 1, scanFrom + 160);
  let iconX = -1;
  let iconBest = 0;
  for (let x = scanFrom; x <= scanTo; x += 1) {
    let n = 0;
    for (let y = 0; y < height; y += 1) {
      const [r, g, b] = pixel(x, y);
      if (classify(r, g, b)) n += 1;
    }
    if (n > iconBest) {
      iconBest = n;
      iconX = x;
    }
  }
  if (iconX < 0 || iconBest < 4) return [];

  // ---- 3. each coloured blob down that column = one calendar row ----
  const x0s = Math.max(0, iconX - 5);
  const x1s = Math.min(width - 1, iconX + 5);
  const perY = [];
  for (let y = 0; y < height; y += 1) {
    const c = { high: 0, medium: 0, low: 0 };
    for (let x = x0s; x <= x1s; x += 1) {
      const k = classify(...pixel(x, y));
      if (k) c[k] += 1;
    }
    perY.push(c);
  }
  const rows = [];
  let run = null;
  let gap = 0;
  const closeRun = () => {
    // an icon cut off by the screenshot edge has its time/date cut off too, so it can't be trusted
    if (run && run.end - run.start >= 5 && run.start > 0 && run.end < height - 1) {
      const tot = run.tot;
      const impact = Object.keys(tot).reduce((a, k) => (tot[k] > tot[a] ? k : a), "low");
      rows.push({ y: (run.start + run.end) / 2, impact });
    }
    run = null;
  };
  for (let y = 0; y < height; y += 1) {
    const c = perY[y];
    const total = c.high + c.medium + c.low;
    if (total >= 3) {
      if (!run) run = { start: y, end: y, tot: { high: 0, medium: 0, low: 0 } };
      run.end = y;
      run.tot.high += c.high;
      run.tot.medium += c.medium;
      run.tot.low += c.low;
      gap = 0;
    } else if (run) {
      gap += 1;
      if (gap > 2) {
        closeRun();
        gap = 0;
      }
    }
  }
  closeRun();
  if (rows.length === 0) return [];

  const pitch = median(
    rows.slice(1).map((r, i) => r.y - rows[i].y).filter((d) => d > 8),
    32
  );
  const wordH = median(words.map((w) => w.y1 - w.y0).filter((h) => h > 6 && h < 40), 18);

  // ---- 4. day headers: weekday word ("Wed") and/or "Dec 9" in the left column ----
  const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dateHeaders = [];
  words.forEach((w) => {
    const t = String(w.text).toLowerCase().replace(/[^a-z]/g, "");
    if (t.length < 3 || t.length > 4 || cx(w) > colCx - 60) return;
    const mi = MONTHS.indexOf(t.slice(0, 3));
    if (mi < 0) return;
    const num = words.find(
      (n) =>
        n !== w &&
        Math.abs(cy(n) - cy(w)) <= 8 &&
        n.x0 >= w.x0 &&
        n.x0 - w.x1 <= 40 &&
        /^[0-9OlI|]{1,2}$/.test(String(n.text).trim())
    );
    if (!num) return;
    const day = Number(String(num.text).replace(/[Il|]/g, "1").replace(/O/g, "0"));
    if (!day || day > 31) return;
    dateHeaders.push({ y: cy(w), date: `${pickYear(mi, day, today)}-${pad(mi + 1)}-${pad(day)}` });
  });

  const weekdayHeaders = [];
  words.forEach((w) => {
    const t = String(w.text).toLowerCase().replace(/[^a-z]/g, "");
    if (t.length !== 3 || cx(w) > colCx - 60) return;
    const wd = WEEKDAYS.indexOf(t);
    if (wd < 0) return;
    // the matching "Dec 9" sits just below the weekday
    const d = dateHeaders.find((h) => h.y > cy(w) - 4 && h.y - cy(w) <= pitch * 1.2);
    weekdayHeaders.push({ y: cy(w), wd, date: d ? d.date : null });
  });

  let headers;
  if (weekdayHeaders.length > 0) {
    headers = weekdayHeaders.sort((a, b) => a.y - b.y);
    const addDays = (iso, n) => {
      const d = new Date(`${iso}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    };
    // days follow each other, so a header whose "Dec 9" was misread is worked out from its neighbours
    for (let i = 1; i < headers.length; i += 1) {
      if (!headers[i].date && headers[i - 1].date) {
        headers[i].date = addDays(headers[i - 1].date, (headers[i].wd - headers[i - 1].wd + 7) % 7 || 7);
      }
    }
    for (let i = headers.length - 2; i >= 0; i -= 1) {
      if (!headers[i].date && headers[i + 1].date) {
        headers[i].date = addDays(headers[i + 1].date, -((headers[i + 1].wd - headers[i].wd + 7) % 7 || 7));
      }
    }
    headers.forEach((h) => {
      if (!h.date) {
        // nothing readable at all: the nearest day to today with that weekday
        for (let n = -3; n <= 3; n += 1) {
          const iso = addDays(today, n);
          if (new Date(`${iso}T12:00:00Z`).getUTCDay() === h.wd) h.date = iso;
        }
      }
    });
  } else {
    headers = dateHeaders.map((h) => ({ y: h.y - 0.56 * pitch, date: h.date })).sort((a, b) => a.y - b.y);
  }

  // ---- 5. attach words to rows and read the fields ----
  const result = [];
  let lastDate = null;
  let lastTime = "";
  rows.forEach((row) => {
    const mine = words.filter((w) => {
      if (Math.abs(cy(w) - row.y) > pitch * 0.5) return false;
      // nearest row wins
      const nearest = rows.reduce((a, r) => (Math.abs(r.y - cy(w)) < Math.abs(a.y - cy(w)) ? r : a), rows[0]);
      return nearest === row;
    });

    const curWord = mine.find((w) => Math.abs(cx(w) - colCx) <= colHalf && currencyOf(w.text));
    const currency = curWord ? currencyOf(curWord.text) : null;

    const timeWord = mine.find((w) => cx(w) < colCx - 10 && parseTime(w.text));
    const allDay = mine.some((w) => cx(w) < colCx - 10 && /^(all|tentative)$/i.test(String(w.text).replace(/[^A-Za-z]/g, "")));

    const titleWords = mine
      .filter((w) => w.x0 > iconX + 8 && /[A-Za-z0-9]/.test(w.text))
      .sort((a, b) => a.x0 - b.x0);
    const parts = [];
    titleWords.forEach((w, i) => {
      if (i === 0 || w.x0 - titleWords[i - 1].x1 <= wordH * 2.5) {
        if (i === 0 || parts.length === i) parts.push(w.text);
      }
    });
    const title = parts
      .join(" ")
      .replace(/\s+/g, " ")
      .replace(/\b([myq])[lI1|/]([myq])\b/gi, "$1/$2") // "m/m", "y/y" that OCR read as "mlm", "yly"
      .trim();

    const hdr = [...headers].reverse().find((h) => h.y <= row.y + pitch * 0.2);
    const date = hdr ? hdr.date : lastDate || today;

    if (date !== lastDate) lastTime = "";
    if (timeWord) lastTime = parseTime(timeWord.text);
    else if (allDay) lastTime = "";
    lastDate = date;

    if (!currency || !title) return;
    result.push({
      event_date: date,
      event_time: lastTime,
      currency,
      title,
      impact: row.impact,
      forecast: "",
      previous: "",
      actual: "",
      source: "screenshot",
    });
  });

  return result;
}

// ---------------- browser side ----------------
const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not open that image."));
    };
    img.src = url;
  });

export async function readCalendarImageFree(file, today, onProgress) {
  const { img, url } = await loadImage(file);
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;

    // original pixels (to read the folder colours)
    const c1 = document.createElement("canvas");
    c1.width = w;
    c1.height = h;
    const ctx1 = c1.getContext("2d", { willReadFrequently: true });
    ctx1.drawImage(img, 0, 0);
    const image = { width: w, height: h, data: ctx1.getImageData(0, 0, w, h).data };

    // 2x bigger copy (OCR is far more accurate on bigger text)
    const scale = 2;
    const c2 = document.createElement("canvas");
    c2.width = w * scale;
    c2.height = h * scale;
    const ctx2 = c2.getContext("2d");
    ctx2.imageSmoothingQuality = "high";
    ctx2.drawImage(img, 0, 0, w * scale, h * scale);

    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker("eng", 1, {
      logger: (m) => {
        if (m.status === "recognizing text" && onProgress) onProgress(Math.round(m.progress * 100));
      },
    });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: "6" });
      const { data } = await worker.recognize(c2, {}, { blocks: true });
      const words = [];
      (data.blocks || []).forEach((b) =>
        b.paragraphs.forEach((p) =>
          p.lines.forEach((l) =>
            l.words.forEach((wd) =>
              words.push({
                text: wd.text,
                x0: wd.bbox.x0 / scale,
                y0: wd.bbox.y0 / scale,
                x1: wd.bbox.x1 / scale,
                y1: wd.bbox.y1 / scale,
              })
            )
          )
        )
      );
      return parseCalendarLayout({ words, image, today });
    } finally {
      await worker.terminate();
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
