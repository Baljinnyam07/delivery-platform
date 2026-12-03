import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listWebOrders } from "@/features/shop/queries";

export const metadata: Metadata = { title: "Вэб захиалга" };

const money = (n: number) => `${Math.round(Number(n)).toLocaleString("en-US")}₮`;
const STATE: Record<string, string> = { PENDING_PAYMENT: "Төлбөр хүлээгдэж буй", PLACED: "Хүргэлт үүссэн", CANCELLED: "Цуцлагдсан", EXPIRED: "Хугацаа дууссан" };

/**
 * Website orders. A PLACED order is already a normal delivery (code N…) in
 * "Хүргэлтүүд" — assign couriers there as usual. This page adds the website
 * view: discount, payment method, QPay state, pinned location.
 */
export default async function ShopOrdersPage({ searchParams }: PageProps<"/shop/orders">) {
  const { state } = await searchParams;
  const rows = await listWebOrders(typeof state === "string" ? state : undefined);

  return (
    <>
      <PageHeader title="Вэб захиалга" description="nekocat.store-оос орсон захиалгууд. Хүргэлт үүссэн захиалга “Хүргэлтүүд” хэсэгт автоматаар орсон." />
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        {[["", "Бүгд"], ["PLACED", STATE.PLACED], ["PENDING_PAYMENT", STATE.PENDING_PAYMENT], ["CANCELLED", STATE.CANCELLED]].map(([v, l]) => (
          <Link key={v} href={v ? `/shop/orders?state=${v}` : "/shop/orders"} className={`rounded-full border px-3 py-1 ${String(state ?? "") === v ? "border-primary text-primary" : "text-muted-foreground"}`}>
            {l}
          </Link>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl neon-panel">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Код</TableHead>
              <TableHead>Огноо</TableHead>
              <TableHead>Харилцагч</TableHead>
              <TableHead>Бараа</TableHead>
              <TableHead>Хаяг</TableHead>
              <TableHead className="text-right">Дүн</TableHead>
              <TableHead>Төлбөр</TableHead>
              <TableHead>Төлөв</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-medium">{o.delivery_id ? <Link className="text-primary hover:underline" href={`/deliveries/${o.delivery_id}`}>{o.delivery_code}</Link> : "—"}</TableCell>
                <TableCell className="whitespace-nowrap">{new Date(o.created_at).toLocaleString("mn-MN", { timeZone: "Asia/Ulaanbaatar", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</TableCell>
                <TableCell>
                  {o.contact_name}
                  <br />
                  <span className="tabular text-muted-foreground">{o.contact_phone}</span>
                </TableCell>
                <TableCell className="text-xs">{o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}</TableCell>
                <TableCell className="text-xs">
                  {o.district}, {o.khoroo}, {o.address_line}
                  <br />
                  <a className="text-primary hover:underline" target="_blank" rel="noopener" href={`https://www.google.com/maps?q=${o.latitude != null ? `${o.latitude},${o.longitude}` : encodeURIComponent(`${o.district} дүүрэг, ${o.khoroo}, ${o.address_line}`)}`}>
                    📍 Газрын зураг
                  </a>
                </TableCell>
                <TableCell className="tabular text-right">
                  {money(o.total)}
                  <br />
                  <span className="text-xs text-muted-foreground">−{money(o.discount_amount)}</span>
                </TableCell>
                <TableCell className="text-xs">
                  {{ QPAY: "QPay", BANK_TRANSFER: "Дансаар", COD: "Бэлэн" }[o.payment_method]} · {o.payment_state === "PAID" ? "төлсөн" : "төлөөгүй"}
                </TableCell>
                <TableCell className="text-xs">{STATE[o.state]}{o.delivery_status ? ` · ${o.delivery_status}` : ""}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
