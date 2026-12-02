"use server";

import { getErrorMessage } from "@delivery/shared";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/features/deliveries/actions";

/*
 * Lucky wheel admin (NEKO website). Writes shop.wheel_prizes and
 * shop.settings; RLS lets active admins do this (policies prizes_admin,
 * settings_admin). The website backend caches settings for a minute.
 */

const prizeSchema = z.object({
  stock: z.number().int().min(0, "0-ээс бага байж болохгүй").max(100000).nullable(),
  weight: z.number().int().min(0, "0-ээс бага байж болохгүй").max(1000),
  is_active: z.boolean(),
});

// "YYYY-MM-DDTHH:mm" from <input type="datetime-local">, read as Ulaanbaatar time.
const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Огноо буруу байна");
const settingsSchema = z
  .object({
    status: z.enum(["SOON", "ACTIVE", "ENDED"]),
    startAt: localDateTime,
    endAt: localDateTime.or(z.literal("")),
  })
  .refine((v) => !v.endAt || v.endAt > v.startAt, { message: "Дуусах огноо эхлэхээс хойш байна", path: ["endAt"] });

const toIso = (local: string) => (local ? `${local}:00+08:00` : "");

function invalid(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? "_")] ??= issue.message;
  return { ok: false, error: "Мэдээллээ шалгана уу.", fieldErrors };
}

export async function updateWheelPrize(id: string, input: unknown): Promise<ActionResult> {
  await getCurrentAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Шагнал олдсонгүй." };
  const parsed = prizeSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.schema("shop").from("wheel_prizes").update(parsed.data).eq("id", id);
  if (error) return { ok: false, error: getErrorMessage(error) };
  revalidatePath("/shop/wheel");
  return { ok: true };
}

export async function updateWheelSettings(input: unknown): Promise<ActionResult> {
  await getCurrentAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { status, startAt, endAt } = parsed.data;
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase
    .schema("shop")
    .from("settings")
    .upsert([
      { key: "wheel_status", value: status, updated_at: now },
      { key: "wheel_start_at", value: toIso(startAt), updated_at: now },
      { key: "wheel_end_at", value: toIso(endAt), updated_at: now },
    ]);
  if (error) return { ok: false, error: getErrorMessage(error) };
  revalidatePath("/shop/wheel");
  return { ok: true };
}
