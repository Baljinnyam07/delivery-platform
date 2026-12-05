"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Card } from "@/components/layout/card";
import { cn } from "@/lib/utils";
import { setCourierRole } from "./actions";

const ROLES = [
  { admin: false, label: "Курьер", hint: "Хүргэлт авч, хүргэнэ." },
  { admin: true, label: "Админ курьер", hint: "Мөн аппын «Данс» табаас дансаар ирсэн захиалгын төлбөрийг шалгаж баталгаажуулна." },
] as const;

/** Courier or admin courier (checks website bank transfers in the courier app). */
export function CourierRole({ courierId, adminCourier }: { courierId: string; adminCourier: boolean }) {
  const [pending, startTransition] = useTransition();

  function choose(admin: boolean) {
    if (admin === adminCourier || pending) return;
    startTransition(async () => {
      const result = await setCourierRole({ courierId, adminCourier: admin });
      if (result.ok) toast.success(admin ? "Админ курьер боллоо." : "Энгийн курьер боллоо.");
      else toast.error(result.error);
    });
  }

  return (
    <Card title="Эрх" description="Аппын эрх солигдоход курьер аппаа дахин нээх хэрэгтэй.">
      <div role="radiogroup" aria-label="Эрх" className="grid gap-2 sm:grid-cols-2">
        {ROLES.map((r) => (
          <button
            key={r.label}
            type="button"
            role="radio"
            aria-checked={adminCourier === r.admin}
            disabled={pending}
            onClick={() => choose(r.admin)}
            className={cn(
              "rounded-lg border px-4 py-3 text-left transition-colors disabled:opacity-60",
              adminCourier === r.admin ? "border-primary bg-primary/5" : "hover:bg-muted",
            )}
          >
            <span className={cn("block text-sm font-semibold", adminCourier === r.admin && "text-primary")}>{r.label}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{r.hint}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
