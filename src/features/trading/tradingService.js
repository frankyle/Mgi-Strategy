// tradingService.js — the one place that reads and writes accounts and trades.
// Funded entries live in `funded_trades`, personal ones in `personal_trades`.
import { supabase } from "../../supabaseClient";

const TABLE = { funded: "funded_trades", personal: "personal_trades" };
export const SETUP_FILE = "supabase/trading_accounts_migration.sql";

const fail = (error) => {
  console.error("Trading service:", error);
  const missing =
    ["42P01", "42703", "PGRST204", "PGRST205"].includes(error?.code) ||
    /trading_accounts|schema cache/i.test(error?.message || "");
  return {
    success: false,
    setupNeeded: missing,
    error: {
      message: missing
        ? `The database is not ready yet. Run ${SETUP_FILE} in Supabase.`
        : error?.message || "Unknown error",
    },
  };
};

const getUser = async () => (await supabase.auth.getUser()).data?.user || null;

const tradesOf = async (type, userId) => {
  const { data, error } = await supabase
    .from(TABLE[type])
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });
  if (error) throw error;
  return (data || []).map((t) => ({ ...t, type }));
};

/** Every account and every trade of the signed-in user. */
export async function loadBook() {
  try {
    const user = await getUser();
    if (!user) return fail({ message: "You are not signed in." });
    const [funded, personal] = await Promise.all([tradesOf("funded", user.id), tradesOf("personal", user.id)]);
    const trades = [...funded, ...personal];
    const { data, error } = await supabase
      .from("trading_accounts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at");
    if (error) return { ...fail(error), accounts: [], trades };
    return { success: true, accounts: data || [], trades };
  } catch (err) {
    return { ...fail(err), accounts: [], trades: [] };
  }
}

export async function saveAccount({ id, type, name, size }) {
  const user = await getUser();
  if (!user) return fail({ message: "You are not signed in." });
  const row = { type, name: name.trim(), size: Number(size) };
  const query = id
    ? supabase.from("trading_accounts").update(row).eq("id", id)
    : supabase.from("trading_accounts").insert({ ...row, user_id: user.id });
  const { data, error } = await query.select().single();
  return error ? fail(error) : { success: true, data };
}

export async function deleteAccount(id) {
  const { error } = await supabase.from("trading_accounts").delete().eq("id", id);
  return error ? fail(error) : { success: true };
}

export async function saveTrade(type, row, id) {
  const user = await getUser();
  if (!user) return fail({ message: "You are not signed in." });
  const query = id
    ? supabase.from(TABLE[type]).update(row).eq("id", id)
    : supabase.from(TABLE[type]).insert({ ...row, user_id: user.id });
  const { data, error } = await query.select().single();
  if (error?.code === "23505") return fail({ message: "That entry already exists. Refresh and try again." });
  return error ? fail(error) : { success: true, data };
}

export async function deleteTrade(type, id) {
  const { error } = await supabase.from(TABLE[type]).delete().eq("id", id);
  return error ? fail(error) : { success: true };
}

/** Keeps linked trades in step when an idea's pair or direction is edited. */
export async function syncIdeaToTrades(ideaId, { pair, signal }) {
  const patch = {};
  if (pair) patch.pair = pair;
  if (signal) patch.signal = signal;
  if (!Object.keys(patch).length) return { success: true };
  const results = await Promise.all(
    Object.values(TABLE).map((t) => supabase.from(t).update(patch).eq("idea_id", String(ideaId)))
  );
  const error = results.find((r) => r.error)?.error;
  return error ? fail(error) : { success: true };
}
