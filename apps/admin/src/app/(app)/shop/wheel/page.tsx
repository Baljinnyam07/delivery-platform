import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { getShopSettings, listWheelPrizes } from "@/features/shop/queries";
import { WheelPrizesTable, WheelSettingsForm, type WheelPrizeRow } from "@/features/shop/wheel-editor";

export const metadata: Metadata = { title: "Урамшууллын хүрд" };

/**
 * Lucky wheel (NEKO website): status and dates ("Тун удахгүй" / Идэвхтэй /
 * Дууссан) and each prize's stock, weight and on/off. How many bags of litter a prize
 * can come up on (spin_levels) is set in the database.
 */
export default async function ShopWheelPage() {
  const [prizes, settings] = await Promise.all([listWheelPrizes(), getShopSettings()]);
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const status = ["SOON", "ACTIVE", "ENDED"].includes(str(settings.wheel_status)) ? (str(settings.wheel_status) as "SOON" | "ACTIVE" | "ENDED") : "ACTIVE";

  return (
    <>
      <PageHeader title="Урамшууллын хүрд" description="Сайтын хүрдний төлөв, хугацаа болон шагналын үлдэгдэл." />
      <div className="grid gap-4">
        <WheelSettingsForm status={status} startAt={str(settings.wheel_start_at)} endAt={str(settings.wheel_end_at) || null} />
        <WheelPrizesTable prizes={prizes as WheelPrizeRow[]} />
      </div>
    </>
  );
}
