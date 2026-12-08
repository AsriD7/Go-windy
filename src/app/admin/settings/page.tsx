import {
  deletePaymentMethodAction,
  savePaymentMethodAction,
  updateSettingsAction,
} from "@/actions/admin";
import { ImageUploadInput } from "@/components/admin/image-upload-input";
import { getAdminSettings } from "@/lib/admin";

export const metadata = { title: "Pengaturan Admin" };

export default async function AdminSettingsPage() {
  const { settings, paymentMethods } = await getAdminSettings();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Pengaturan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Atur aturan sewa, buffer, hold, dan metode pembayaran.
        </p>
      </div>

      {settings ? (
        <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
          <h2 className="text-sm font-semibold text-foreground">Aturan global</h2>
          <form action={updateSettingsAction} className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Buffer (menit)</span>
                <input type="number" name="buffer_minutes" defaultValue={settings.buffer_minutes} className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              </label>
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Hold (menit)</span>
                <input type="number" name="hold_minutes" defaultValue={settings.hold_minutes} className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              </label>
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Batal mandiri (menit)</span>
                <input type="number" name="cancel_window_minutes" defaultValue={settings.cancel_window_minutes} className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              </label>
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Min jam</span>
                <input type="number" name="min_rental_hours" defaultValue={settings.min_rental_hours} className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              </label>
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Maks jam</span>
                <input type="number" name="max_rental_hours" defaultValue={settings.max_rental_hours} className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              </label>
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Buka</span>
                <input type="time" name="open_time" defaultValue={settings.open_time.slice(0, 5)} className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              </label>
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Tutup</span>
                <input type="time" name="close_time" defaultValue={settings.close_time.slice(0, 5)} className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">WhatsApp Admin</span>
                <input
                  type="tel"
                  name="admin_whatsapp"
                  defaultValue={settings.admin_whatsapp ?? ""}
                  placeholder="0812xxxxxxxx / 62812xxxxxxxx"
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                />
              </label>
              <label className="text-xs">
                <span className="font-medium text-muted-foreground">Telepon Admin (opsional)</span>
                <input
                  type="tel"
                  name="admin_phone"
                  defaultValue={settings.admin_phone ?? ""}
                  placeholder="0812xxxxxxxx"
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                />
              </label>
            </div>
            <label className="block text-xs">
              <span className="font-medium text-muted-foreground">Kebijakan sewa</span>
              <textarea name="rental_policy" rows={3} defaultValue={settings.rental_policy} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted-foreground">Kebijakan pembatalan/refund</span>
              <textarea name="refund_policy" rows={3} defaultValue={settings.refund_policy} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
            </label>
            <button type="submit" className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">Simpan pengaturan</button>
          </form>
        </section>
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          Pengaturan belum tersedia. Pastikan Supabase terkonfigurasi.
        </p>
      )}

      <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">Metode pembayaran</h2>
        <form action={savePaymentMethodAction} className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input name="code" required placeholder="Kode (BCA)" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
            <input name="name" required placeholder="Nama" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
          </div>
          <select name="type" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm">
            <option value="bank_transfer">Transfer bank</option>
            <option value="qris">QRIS</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input name="account_number" placeholder="No. rekening" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
            <input name="account_holder" placeholder="Atas nama" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
          </div>
          <ImageUploadInput name="qris_image_url" bucket="payment-qris" label="Gambar QRIS" />
          <input name="instructions" placeholder="Instruksi" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
          <div className="flex items-center gap-3">
            <input type="number" name="sort_order" defaultValue={0} className="h-10 w-24 rounded-xl border border-border bg-background px-3 text-sm" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked className="h-4 w-4 accent-primary" /> Aktif</label>
          </div>
          <button type="submit" className="h-10 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90">Tambah metode</button>
        </form>

        <ul className="mt-4 divide-y divide-border/70">
          {paymentMethods.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{m.name} <span className="font-mono text-xs text-muted-foreground">({m.code})</span></p>
                <p className="text-[11px] text-muted-foreground">{m.type} / {m.account_number || "-"} / {m.is_active ? "aktif" : "nonaktif"}</p>
              </div>
              <form action={deletePaymentMethodAction}>
                <input type="hidden" name="id" value={m.id} />
                <button type="submit" className="text-xs font-semibold text-destructive hover:underline">Hapus</button>
              </form>
            </li>
          ))}
          {paymentMethods.length === 0 && <li className="py-4 text-center text-sm text-muted-foreground">Belum ada metode pembayaran.</li>}
        </ul>
      </section>
    </div>
  );
}
