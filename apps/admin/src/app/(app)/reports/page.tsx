import { formatDate, formatMNT } from "@delivery/shared";
import { DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import { Card, Kpi, KpiStrip } from "@/components/layout/card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DailyDeliveredChart } from "@/features/stats/daily-chart";
import { DateRangePicker } from "@/features/stats/date-range-picker";
import { getCourierStats, getDailyReport, getFactoryReport, parseDateRange } from "@/features/stats/queries";
import { AddExpenseButton, DeleteExpenseButton } from "@/features/expenses/expense-dialogs";
import { listExpenseFactories, listExpenses } from "@/features/expenses/queries";
import { FactoryIcon } from "lucide-react";

export const metadata: Metadata = { title: "Тайлан" };

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const range = parseDateRange(await searchParams);
  const [days, couriers, factories, expenses, expenseFactories] = await Promise.all([
    getDailyReport(range),
    getCourierStats(range),
    getFactoryReport(range),
    listExpenses(range),
    listExpenseFactories(),
  ]);

  const totals = days.reduce(
    (acc, d) => ({
      created: acc.created + d.created,
      delivered: acc.delivered + d.delivered,
      cancelled: acc.cancelled + d.cancelled,
      cash: acc.cash + Number(d.cash),
      transfer: acc.transfer + Number(d.transfer),
      qpay: acc.qpay + Number(d.qpay),
    }),
    { created: 0, delivered: 0, cancelled: 0, cash: 0, transfer: 0, qpay: 0 },
  );
  const rows = days.map((d) => ({ ...d, cash: Number(d.cash), transfer: Number(d.transfer), qpay: Number(d.qpay) }));
  const activeCouriers = couriers.filter((c) => c.delivered_count > 0 || Number(c.cash_collected) > 0 || Number(c.transfer_collected) > 0);

  return (
    <>
      <PageHeader
        title="Тайлан"
        description={`${formatDate(range.from)} – ${formatDate(range.to)}`}
        actions={
          <Button variant="outline" asChild className="h-9">
            <a href={`/reports/export?from=${range.from}&to=${range.to}`} download>
              <DownloadIcon />
              CSV татах
            </a>
          </Button>
        }
      />

      <div className="space-y-6">
        <DateRangePicker from={range.from} to={range.to} />

        <KpiStrip cols={6}>
          <Kpi label="Бүртгэсэн" value={totals.created} />
          <Kpi label="Хүргэсэн" value={totals.delivered} />
          <Kpi label="Цуцалсан" value={totals.cancelled} />
          <Kpi label="Бэлэн орлого" value={formatMNT(totals.cash)} />
          <Kpi label="Дансаар орлого" value={formatMNT(totals.transfer)} />
          <Kpi label="QPay орлого" value={formatMNT(totals.qpay)} />
        </KpiStrip>

        {factories.length > 0 ? (
          <div className="grid gap-6 xl:grid-cols-2">
            {factories.map((f) => (
              <Card
                key={f.factoryId}
                title={
                  <span className="flex items-center gap-2">
                    <FactoryIcon className="size-4 text-neon-violet" />
                    {f.factoryName}
                  </span>
                }
                description={`Хүргэсэн ${f.deliveredQty} ширхэг · ${formatMNT(f.deliveredAmount)}${f.inTransitQty ? ` · замд ${f.inTransitQty}` : ""}`}
                action={
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/reports/factory-export?factory=${f.factoryId}&from=${range.from}&to=${range.to}`} download>
                      <DownloadIcon />
                      CSV
                    </a>
                  </Button>
                }
                bodyClassName="px-0 py-0"
              >
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">Бараа</TableHead>
                      <TableHead className="text-right">Хүргэсэн</TableHead>
                      <TableHead className="text-right">Дүн</TableHead>
                      <TableHead className="text-right">Замд</TableHead>
                      <TableHead className="pr-5 text-right">Нөөц</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {f.products.map((p) => (
                      <TableRow key={p.productId}>
                        <TableCell className="pl-5">
                          <div className="font-medium">{p.name}</div>
                          <div className="tabular text-xs text-muted-foreground">{formatMNT(p.unitPrice)} / {p.unit}</div>
                        </TableCell>
                        <TableCell className="tabular text-right font-semibold">{p.deliveredQty}</TableCell>
                        <TableCell className="tabular text-right">{formatMNT(p.deliveredAmount)}</TableCell>
                        <TableCell className="tabular text-right text-muted-foreground">{p.inTransitQty || "—"}</TableCell>
                        <TableCell className="tabular pr-5 text-right text-muted-foreground">{p.stock}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <dl className="space-y-1.5 border-t bg-white/[0.03] px-5 py-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Хүргэсэн дүн</dt>
                    <dd className="tabular">{formatMNT(f.deliveredAmount)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Зардал</dt>
                    <dd className="tabular">
                      {expenses.byFactory.get(f.factoryId) ? "−" : ""}
                      {formatMNT(expenses.byFactory.get(f.factoryId) ?? 0)}
                    </dd>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <dt>Цэвэр үлдэгдэл</dt>
                    <dd className="tabular">{formatMNT(f.deliveredAmount - (expenses.byFactory.get(f.factoryId) ?? 0))}</dd>
                  </div>
                </dl>
              </Card>
            ))}
          </div>
        ) : null}

        <Card
          title="Зардал"
          description={expenses.rows.length ? `${expenses.rows.length} бүртгэл · нийт ${formatMNT(expenses.total)}` : "Энэ хугацаанд зардал бүртгээгүй."}
          action={<AddExpenseButton factories={expenseFactories} />}
          bodyClassName="px-0 py-0"
        >
          {expenses.rows.length ? (
            <div className="max-h-[420px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Огноо</TableHead>
                    <TableHead>Тайлбар</TableHead>
                    <TableHead>Брэнд</TableHead>
                    <TableHead className="text-right">Дүн</TableHead>
                    <TableHead className="w-12 pr-5" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.rows.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="tabular pl-5">{formatDate(e.spent_on)}</TableCell>
                      <TableCell className="max-w-[280px]">
                        <div className="truncate font-medium">{e.description}</div>
                        {e.creator ? <div className="truncate text-[11px] text-muted-foreground">{e.creator.full_name}</div> : null}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {e.factory?.name ?? `Хуваасан (${e.allocations.length})`}
                      </TableCell>
                      <TableCell className="tabular text-right">{formatMNT(e.amount)}</TableCell>
                      <TableCell className="pr-5 text-right">
                        <DeleteExpenseButton expense={{ id: e.id, description: e.description, amount: e.amount }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : null}
        </Card>

        <Card title="Өдөр тутам хүргэсэн" description="Улаанбаатарын цагаар">
          <DailyDeliveredChart days={rows} />
        </Card>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Өдрөөр" bodyClassName="px-0 py-0">
            <div className="max-h-[420px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Огноо</TableHead>
                    <TableHead className="text-right">Бүртгэсэн</TableHead>
                    <TableHead className="text-right">Хүргэсэн</TableHead>
                    <TableHead className="text-right">Цуцалсан</TableHead>
                    <TableHead className="pr-5 text-right">Орлого</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...rows].reverse().map((d) => (
                    <TableRow key={d.day}>
                      <TableCell className="tabular pl-5">{formatDate(d.day)}</TableCell>
                      <TableCell className="tabular text-right">{d.created}</TableCell>
                      <TableCell className="tabular text-right font-medium">{d.delivered}</TableCell>
                      <TableCell className="tabular text-right">{d.cancelled}</TableCell>
                      <TableCell className="tabular pr-5 text-right">{formatMNT(d.cash + d.transfer + d.qpay)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>

          <Card title="Курьераар" bodyClassName="px-0 py-0">
            {activeCouriers.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted-foreground">Энэ хугацаанд курьерын гүйцэтгэл алга.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Курьер</TableHead>
                    <TableHead className="text-right">Хүргэсэн</TableHead>
                    <TableHead className="text-right">Бэлэн</TableHead>
                    <TableHead className="pr-5 text-right">Дансаар</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeCouriers.map((c) => (
                    <TableRow key={c.courier_id}>
                      <TableCell className="pl-5 font-medium">{c.full_name}</TableCell>
                      <TableCell className="tabular text-right">{c.delivered_count}</TableCell>
                      <TableCell className="tabular text-right">{formatMNT(c.cash_collected)}</TableCell>
                      <TableCell className="tabular pr-5 text-right">{formatMNT(c.transfer_collected)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
