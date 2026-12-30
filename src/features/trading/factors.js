// The five entry factors, shared by the Traders Idea form and the trade ticket.
export const KEY_FVGS = [3, 6, 9, 12];

export const FACTORS = [
  { key: "structure", label: "BOS / CHoCH against the direction of bias" },
  { key: "liquidity", label: "Liquidity: weekly open, monthly open, monthly high or low" },
  { key: "keyFvg", label: `FVG ${KEY_FVGS.join(", ")} in the direction of bias` },
  { key: "otherFvg", label: "Any other FVG" },
  { key: "movingAverage", label: "Direction agrees with the moving average" },
];

// items[key] = { on, source: "manual" | "chart", status: "yes" | "no" | "unread", note }
export const factorItems = (saved) => saved?.items || {};
export const factorCount = (saved) => FACTORS.filter((f) => factorItems(saved)[f.key]?.on).length;

// A chart reading never overrides something you ticked or unticked yourself.
export const mergeReading = (saved, reading) => {
  const items = { ...factorItems(saved) };
  FACTORS.forEach(({ key }) => {
    if (items[key]?.source === "manual") return;
    const r = reading?.[key];
    const status = ["yes", "no"].includes(r?.status) ? r.status : "unread";
    items[key] = { on: status === "yes", source: "chart", status, note: String(r?.note || "") };
  });
  return { items };
};

export const factorSummary = (saved) => {
  const met = FACTORS.map((f, i) => (factorItems(saved)[f.key]?.on ? i + 1 : null)).filter(Boolean);
  return `[Factors ${met.length}/${FACTORS.length}${met.length ? `: ${met.join(",")}` : ""}] `;
};
