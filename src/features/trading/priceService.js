export async function fetchPrice(pair) {
  try {
    const res = await fetch(`/api/price?pair=${encodeURIComponent(pair)}`);
    const body = await res.json();
    if (!res.ok || !(body.price > 0)) return { success: false };
    const time = new Date(body.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return { success: true, price: body.price, source: body.source, time };
  } catch {
    return { success: false };
  }
}
