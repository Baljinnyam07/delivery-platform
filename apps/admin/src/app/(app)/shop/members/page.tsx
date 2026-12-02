import type { Metadata } from "next";
import { Card } from "@/components/layout/card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listMembers, listShopProducts, parseMemberFilters } from "@/features/shop/queries";

export const metadata: Metadata = { title: "Вэб гишүүд" };

const money = (n: number) => `${Math.round(Number(n)).toLocaleString("en-US")}₮`;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("mn-MN", { timeZone: "Asia/Ulaanbaatar" }) : "—");

/**
 * NEKO website members with purchase-history filters (order count, total
 * spent, recency, bought product). The same filters will feed mass SMS /
 * email campaigns (later phase).
 */
export default async function ShopMembersPage({ searchParams }: PageProps<"/shop/members">) {
  const params = await searchParams;
  const filters = parseMemberFilters(params);
  const [members, products] = await Promise.all([listMembers(filters), listShopProducts()]);

  return (
    <>
      <PageHeader title="Вэб гишүүд" description="nekocat.store-д утас / и-мэйлээр бүртгүүлсэн гишүүд ба худалдан авалтын түүх." />

      <Card className="mb-4">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)_auto] lg:items-end">
          <label className="grid gap-1 text-xs text-muted-foreground">
            Хайх
            <Input name="q" defaultValue={filters.q} placeholder="Нэр, утас, и-мэйл" />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Мин. захиалга
            <Input name="minOrders" type="number" min={0} defaultValue={filters.minOrders} />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Мин. нийт дүн ₮
            <Input name="minSpent" type="number" min={0} step={1000} defaultValue={filters.minSpent} />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Сүүлд авсан
            <select name="recency" defaultValue={filters.recencyDays ?? ""} className="h-9 rounded-md border bg-transparent px-2 text-sm">
              <option value="">Хамаагүй</option>
              <option value="30">30 хоногт</option>
              <option value="60">60 хоногт</option>
              <option value="-60">60+ хоног аваагүй</option>
              <option value="-90">90+ хоног аваагүй</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Авсан бараа
            <select name="product" defaultValue={filters.productId ?? ""} className="h-9 rounded-md border bg-transparent px-2 text-sm">
              <option value="">Хамаагүй</option>
              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit">Шүүх</Button>
        </form>
      </Card>

      <div className="overflow-hidden rounded-xl neon-panel">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Нэр</TableHead>
              <TableHead>Утас</TableHead>
              <TableHead>И-мэйл</TableHead>
              <TableHead className="text-right">Захиалга</TableHead>
              <TableHead className="text-right">Нийт</TableHead>
              <TableHead>Сүүлийн</TableHead>
              <TableHead>Бүртгүүлсэн</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  Шүүлтэд тохирох гишүүн алга
                </TableCell>
              </TableRow>
            ) : (
              members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.full_name || "—"}</TableCell>
                  <TableCell className="tabular">{m.phone ?? "—"}</TableCell>
                  <TableCell>{m.email ?? "—"}</TableCell>
                  <TableCell className="tabular text-right">{m.order_count}</TableCell>
                  <TableCell className="tabular text-right">{money(m.total_spent)}</TableCell>
                  <TableCell>{day(m.last_order_at)}</TableCell>
                  <TableCell>{day(m.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{members.length} гишүүн · Масс SMS / и-мэйл илгээх хэсэг дараагийн шатанд энэ шүүлтүүрийг ашиглана.</p>
    </>
  );
}
