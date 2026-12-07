import { getAdminInventory } from "@/lib/admin";
import {
  deleteBikeAction,
  deleteCategoryAction,
  saveBikeAction,
  saveCategoryAction,
} from "@/actions/admin";
import { formatRupiah } from "@/lib/format";
import { ImageUploadInput } from "@/components/admin/image-upload-input";
import { AdminInventoryTabs } from "@/components/admin/admin-inventory-tabs";

export const metadata = { title: "Inventaris Admin" };

export default async function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const tab = params.tab === "bikes" ? "bikes" : "categories";
  const { categories, bikes } = await getAdminInventory();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Inventaris
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola kategori dan sepeda beserta stoknya.
        </p>
      </div>

      <AdminInventoryTabs active={tab} />

      {tab === "categories" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <h2 className="text-sm font-semibold text-foreground">Tambah kategori</h2>
            <form action={saveCategoryAction} className="mt-3 space-y-2">
              <input name="name" required placeholder="Nama kategori" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input name="slug" required placeholder="slug" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
                <input name="code" required placeholder="KODE" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              </div>
              <input name="description" placeholder="Deskripsi (opsional)" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <div className="flex items-center gap-3">
                <input type="number" name="sort_order" defaultValue={0} className="h-10 w-24 rounded-xl border border-border bg-background px-3 text-sm" />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked className="h-4 w-4 accent-primary" /> Aktif</label>
              </div>
              <button type="submit" className="h-10 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90">Simpan kategori</button>
            </form>
          </section>

          <section className="space-y-2">
            {categories.map((c) => (
              <div key={c.id} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{c.name} <span className="font-mono text-xs text-muted-foreground">({c.code})</span></p>
                    <p className="text-[11px] text-muted-foreground">/{c.slug} / urutan {c.sort_order} / {c.is_active ? "aktif" : "nonaktif"}</p>
                  </div>
                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="text-xs font-semibold text-destructive hover:underline">Hapus</button>
                  </form>
                </div>
              </div>
            ))}
            {categories.length === 0 && <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">Belum ada kategori.</p>}
          </section>
        </div>
      )}

      {tab === "bikes" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <h2 className="text-sm font-semibold text-foreground">Tambah sepeda</h2>
            <form action={saveBikeAction} className="mt-3 space-y-2">
              <select name="category_id" required className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none">
                <option value="">Pilih kategori</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input name="name" required placeholder="Nama sepeda" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <input name="slug" required placeholder="slug" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <input name="description" placeholder="Deskripsi" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" name="hourly_rate" required placeholder="Tarif/jam" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
                <input type="number" name="stock" required min={0} defaultValue={1} placeholder="Stok unit" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              </div>
              <ImageUploadInput name="image_url" bucket="bike-images" label="Foto sepeda" />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked className="h-4 w-4 accent-primary" /> Aktif</label>
              <button type="submit" className="h-10 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90">Simpan sepeda</button>
            </form>
          </section>

          <section className="space-y-2">
            {bikes.map((b) => (
              <div key={b.id} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{b.name}</p>
                    <p className="text-[11px] text-muted-foreground">{b.category_name} / {formatRupiah(b.hourly_rate)}/jam / stok {b.stock} / {b.is_active ? "aktif" : "nonaktif"}</p>
                  </div>
                  <form action={deleteBikeAction}>
                    <input type="hidden" name="id" value={b.id} />
                    <button type="submit" className="text-xs font-semibold text-destructive hover:underline">Hapus</button>
                  </form>
                </div>
              </div>
            ))}
            {bikes.length === 0 && <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">Belum ada sepeda.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
