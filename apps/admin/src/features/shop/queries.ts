import "server-only";

import { createClient } from "@/lib/supabase/server";

/*
 * NEKO website ("shop" schema) — admin reads.
 * RLS: every shop policy requires private.is_admin(), same as the rest of the admin.
 * Requires `pnpm db:types` after the NEKO migrations so Database includes "shop",
 * and "shop" in Supabase → Settings → API → Exposed schemas.
 */

export type WebOrderRow = {
  id: string;
  public_token: string;
  delivery_id: string | null;
  delivery_code: string | null;
  delivery_status: string | null;
  state: "PENDING_PAYMENT" | "PLACED" | "CANCELLED" | "EXPIRED";
  contact_name: string;
  contact_phone: string;
  items: { product_id: string; name: string; quantity: number; site_unit_price: number }[];
  subtotal: number;
  discount_amount: number;
  total: number;
  payment_method: "QPAY" | "BANK_TRANSFER" | "COD";
  payment_state: "UNPAID" | "PAID" | "REFUNDED";
  district: string;
  khoroo: string;
  address_line: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};

export async function listWebOrders(state?: string): Promise<WebOrderRow[]> {
  const supabase = await createClient();
  let q = supabase
    .schema("shop")
    .from("v_orders")
    .select("id, public_token, delivery_id, delivery_code, delivery_status, state, contact_name, contact_phone, items, subtotal, discount_amount, total, payment_method, payment_state, district, khoroo, address_line, latitude, longitude, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  // Only known states reach the query (the value comes from the URL).
  const STATES = ["PENDING_PAYMENT", "PLACED", "CANCELLED", "EXPIRED"] as const;
  if (state && (STATES as readonly string[]).includes(state)) q = q.eq("state", state as (typeof STATES)[number]);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as WebOrderRow[];
}

export type MemberFilters = { q?: string; minOrders?: number; minSpent?: number; recencyDays?: number; productId?: string };

export function parseMemberFilters(p: Record<string, string | string[] | undefined>): MemberFilters {
  const one = (k: string) => (Array.isArray(p[k]) ? p[k]![0] : p[k]) || undefined;
  const num = (k: string) => (one(k) && !Number.isNaN(Number(one(k))) ? Number(one(k)) : undefined);
  return { q: one("q"), minOrders: num("minOrders"), minSpent: num("minSpent"), recencyDays: num("recency"), productId: one("product") };
}

export type MemberRow = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  marketing_opt_in: boolean;
  created_at: string;
  order_count: number;
  total_spent: number;
  last_order_at: string | null;
  product_ids: string[];
};

/** Members with purchase-history aggregates, filtered like the backend's campaign segments. */
export async function listMembers(f: MemberFilters): Promise<MemberRow[]> {
  const supabase = await createClient();
  let q = supabase.schema("shop").from("v_customer_stats").select("*").order("last_order_at", { ascending: false, nullsFirst: false }).limit(500);
  if (f.minOrders) q = q.gte("order_count", f.minOrders);
  if (f.minSpent) q = q.gte("total_spent", f.minSpent);
  if (f.productId) q = q.contains("product_ids", [f.productId]);
  if (f.recencyDays && f.recencyDays > 0) q = q.gte("last_order_at", new Date(Date.now() - f.recencyDays * 864e5).toISOString());
  if (f.recencyDays && f.recencyDays < 0) q = q.or(`last_order_at.is.null,last_order_at.lt.${new Date(Date.now() + f.recencyDays * 864e5).toISOString()}`);
  if (f.q) {
    const s = f.q.replace(/[%,()]/g, "");
    q = q.or(`full_name.ilike.%${s}%,phone.ilike.%${s}%,email.ilike.%${s}%`);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as MemberRow[];
}

/** Products sold on the website, for the "bought product" filter. */
export async function listShopProducts() {
  const supabase = await createClient();
  const { data, error } = await supabase.schema("shop").from("product_listings").select("product_id, title, is_gift").eq("is_gift", false).order("sort");
  if (error) throw error;
  return data ?? [];
}

export async function listWheelPrizes() {
  const supabase = await createClient();
  const { data, error } = await supabase.schema("shop").from("wheel_prizes").select("id, label, color, weight, stock, reward_type, reward_value, is_active, spin_levels").order("sort");
  if (error) throw error;
  return data ?? [];
}

export async function getShopSettings() {
  const supabase = await createClient();
  const { data, error } = await supabase.schema("shop").from("settings").select("key, value");
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<string, unknown>;
}
