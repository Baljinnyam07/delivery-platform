"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card } from "@/components/layout/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { updateWheelPrize, updateWheelSettings } from "./wheel-actions";

export type WheelPrizeRow = {
  id: string;
  label: string;
  color: string;
  weight: number;
  stock: number | null;
  reward_type: string;
  is_active: boolean;
  spin_levels: number[];
};

type Status = "SOON" | "ACTIVE" | "ENDED";

const STATUS: { value: Status; label: string; hint: string }[] = [
  { value: "SOON", label: "Тун удахгүй", hint: "Сайт дээр «Тун удахгүй» гэж харагдана, эргүүлэх боломжгүй." },
  { value: "ACTIVE", label: "Идэвхтэй", hint: "Эхлэх огнооноос дуусах огноо хүртэл ажиллана. Эхлэхээс өмнө «Тун удахгүй», дууссаны дараа «Дууссан»." },
  { value: "ENDED", label: "Дууссан", hint: "Сайт дээр «Урамшуулал дууссан» гэж харагдана." },
];

/** ISO date → "YYYY-MM-DDTHH:mm" in Ulaanbaatar time, for <input type="datetime-local">. */
function toLocal(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** How many bags of litter in the order this prize can come up for (4 = 4 or more), in words. */
function levelsText(levels: number[]) {
  if (!levels.length) return "Гарахгүй";
  return [...levels].sort((a, b) => a - b).map((l) => (l >= 4 ? "4+" : String(l))).join(", ") + " элс";
}

export function WheelSettingsForm({ status, startAt, endAt }: { status: Status; startAt: string; endAt: string | null }) {
  const [value, setValue] = useState({ status, startAt: toLocal(startAt), endAt: toLocal(endAt) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const result = await updateWheelSettings(value);
      if (result.ok) {
        setErrors({});
        toast.success("Хүрдний төлөв хадгалагдлаа. Сайтад 1 минутын дотор шинэчлэгдэнэ.");
      } else {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
      }
    });

  return (
    <Card title="Төлөв ба хугацаа" description="Сайт дээр хүрд хэзээ, ямар төлөвтэй харагдахыг тохируулна (Улаанбаатарын цагаар).">
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-end">
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Төлөв</span>
          <select
            value={value.status}
            onChange={(e) => setValue((v) => ({ ...v, status: e.target.value as Status }))}
            className="h-8 rounded-lg border border-input bg-white/[0.03] px-2.5 text-sm outline-none focus-visible:border-neon-cyan dark:bg-input/30"
          >
            {STATUS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Эхлэх</span>
          <Input type="datetime-local" value={value.startAt} aria-invalid={!!errors.startAt} onChange={(e) => setValue((v) => ({ ...v, startAt: e.target.value }))} />
          {errors.startAt ? <span className="text-xs text-destructive">{errors.startAt}</span> : null}
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Дуусах (заавал биш)</span>
          <Input type="datetime-local" value={value.endAt} aria-invalid={!!errors.endAt} onChange={(e) => setValue((v) => ({ ...v, endAt: e.target.value }))} />
          {errors.endAt ? <span className="text-xs text-destructive">{errors.endAt}</span> : null}
        </label>
        <Button onClick={save} disabled={pending}>
          {pending ? "Хадгалж байна…" : "Хадгалах"}
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{STATUS.find((s) => s.value === value.status)?.hint}</p>
    </Card>
  );
}

function PrizeRow({ prize }: { prize: WheelPrizeRow }) {
  const unlimited = prize.stock === null;
  const [stock, setStock] = useState(unlimited ? "" : String(prize.stock));
  const [weight, setWeight] = useState(String(prize.weight));
  const [active, setActive] = useState(prize.is_active);
  const [pending, startTransition] = useTransition();
  const dirty = (unlimited ? false : stock !== String(prize.stock)) || weight !== String(prize.weight) || active !== prize.is_active;

  const save = () =>
    startTransition(async () => {
      const result = await updateWheelPrize(prize.id, {
        stock: unlimited ? null : Number(stock),
        weight: Number(weight),
        is_active: active,
      });
      if (result.ok) toast.success(`“${prize.label}” хадгалагдлаа.`);
      else toast.error(result.fieldErrors ? Object.values(result.fieldErrors)[0] : result.error);
    });

  return (
    <TableRow>
      <TableCell>
        <span className="mr-2 inline-block size-3 rounded-full align-middle" style={{ background: prize.color }} />
        {prize.label}
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">{levelsText(prize.spin_levels)}</TableCell>
      <TableCell className="w-28">
        {unlimited ? (
          <span className="text-muted-foreground">∞</span>
        ) : (
          <Input type="number" min={0} inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} className="tabular text-right" />
        )}
      </TableCell>
      <TableCell className="w-24">
        <Input type="number" min={0} inputMode="numeric" value={weight} onChange={(e) => setWeight(e.target.value)} className="tabular text-right" />
      </TableCell>
      <TableCell>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-[var(--neon-cyan)]" />
          {active ? "Тийм" : "Үгүй"}
        </label>
      </TableCell>
      <TableCell className="text-right">
        <Button size="sm" variant={dirty ? "default" : "outline"} disabled={!dirty || pending} onClick={save}>
          {pending ? "…" : "Хадгалах"}
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function WheelPrizesTable({ prizes }: { prizes: WheelPrizeRow[] }) {
  return (
    <Card
      title="Шагналууд"
      description="Үлдэгдэл: хожигдох бүрт 1 хасагдана, 0 бол гарахгүй. Шагнал нь захиалгад хэдэн элс байгаагаас хамаарна (4 = 4 ба түүнээс дээш). Магадлал = жин × үлдэгдэл, тухайн тооны элсэнд гарах шагналуудын дунд. Тэдгээр нь дуусвал бага тооны элсний шагнал гарна."
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Шагнал</TableHead>
            <TableHead>Хэдэн элс авахад</TableHead>
            <TableHead>Үлдэгдэл</TableHead>
            <TableHead>Жин</TableHead>
            <TableHead>Идэвхтэй</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {prizes.map((p) => (
            <PrizeRow key={p.id} prize={p} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
