import { getAdminCustomers } from "@/lib/admin";
import { formatRupiah } from "@/lib/format";
import { formatBookingDateTime } from "@/lib/booking-status";

export const metadata = { title: "Pelanggan Admin" };

export default async function AdminCustomersPage() {
  const customers = await getAdminCustomers();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Pelanggan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {customers.length} pelanggan terdaftar.
        </p>
      </div>

      {customers.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Belum ada pelanggan.
        </p>
      ) : (
        <div className="space-y-2">
          {customers.map((customer) => (
            <div
              key={customer.id}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {customer.full_name || "Pelanggan"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {customer.phone || "Tanpa nomor"} / sejak{" "}
                    {formatBookingDateTime(customer.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-primary">
                    {formatRupiah(customer.totalSpent)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {customer.bookingCount} booking
                  </p>
                </div>
              </div>
              {customer.lastBookingAt ? (
                <p className="mt-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                  Booking terakhir: {formatBookingDateTime(customer.lastBookingAt)}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
