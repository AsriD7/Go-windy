import { getAdminReport } from "@/lib/admin";
import { BOOKING_STATUS_META, PAYMENT_STATUS_META } from "@/lib/booking-status";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "Laporan Admin" };

function defaultRange(): { from: string; to: string } {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { from: iso(from), to: iso(now) };
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const def = defaultRange();
  const from = params.from ?? def.from;
  const to = params.to ?? def.to;
  const rows = await getAdminReport(from, to);

  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);
  const paidAmount = rows
    .filter((r) => r.paymentStatus === "verified")
    .reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Laporan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Rekap transaksi berdasarkan rentang tanggal.
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-2 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex-1">
          <label className="block text-[11px] font-medium text-muted-foreground" htmlFor="from">Dari</label>
          <input id="from" type="date" name="from" defaultValue={from} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
        </div>
        <div className="flex-1">
          <label className="block text-[11px] font-medium text-muted-foreground" htmlFor="to">Sampai</label>
          <input id="to" type="date" name="to" defaultValue={to} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
        </div>
        <button type="submit" className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">Terapkan</button>
      </form>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <p className="text-xs text-muted-foreground">Total Transaksi</p>
          <p className="mt-0.5 font-display text-xl font-bold text-foreground">{formatRupiah(totalAmount)}</p>
          <p className="text-[11px] text-muted-foreground">{rows.length} booking</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <p className="text-xs text-muted-foreground">Terverifikasi</p>
          <p className="mt-0.5 font-display text-xl font-bold text-primary">{formatRupiah(paidAmount)}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Tidak ada transaksi pada rentang ini.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-border bg-secondary/50 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Kode</th>
                <th className="px-4 py-2.5 font-semibold">Pelanggan</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Bayar</th>
                <th className="px-4 py-2.5 font-semibold">Metode</th>
                <th className="px-4 py-2.5 text-right font-semibold">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.map((r) => (
                <tr key={r.bookingCode} className="text-xs">
                  <td className="px-4 py-2.5 font-mono">{r.bookingCode}</td>
                  <td className="px-4 py-2.5">{r.customerName}</td>
                  <td className="px-4 py-2.5">
                    <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", BOOKING_STATUS_META[r.status].badgeClassName)}>
                      {BOOKING_STATUS_META[r.status].label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", PAYMENT_STATUS_META[r.paymentStatus].badgeClassName)}>
                      {PAYMENT_STATUS_META[r.paymentStatus].label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{r.method}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatRupiah(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
