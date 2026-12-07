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
import Link from "next/link";

export const metadata = { title: "Inventaris Admin" };

export default async function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; edit?: string }>;
}) {
  const params = await searchParams;
  const tab = params.tab === "bikes" ? "bikes" : "categories";
  const { categories, bikes } = await getAdminInventory();

  const editingCategory =
    tab === "categories" && params.edit
      ? categories.find((c) => c.id === params.edit) ?? null
      : null;
  const editingBike =
    tab === "bikes" && params.edit
      ? bikes.find((b) => b.id === params.edit) ?? null
      : null;

  const editSpecs =
    editingBike && editingBike.specs && typeof editingBike.specs === "object" && !Array.isArray(editingBike.specs)
      ? (editingBike.specs as Record<string, unknown>)
      : {};
  const specValue = (key: string): string => {
    const v = editSpecs[key];
    return typeof v === "string" || typeof v === "number" ? String(v) : "";
  };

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
            <h2 className="text-sm font-semibold text-foreground">{editingCategory ? "Edit kategori" : "Tambah kategori"}</h2>
            <form key={editingCategory?.id ?? "new"} action={saveCategoryAction} className="mt-3 space-y-2">
              {editingCategory && <input type="hidden" name="id" value={editingCategory.id} />}
              <input name="name" required placeholder="Nama kategori" defaultValue={editingCategory?.name ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input name="slug" required placeholder="slug" defaultValue={editingCategory?.slug ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
                <input name="code" required placeholder="KODE" defaultValue={editingCategory?.code ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              </div>
              <input name="description" placeholder="Deskripsi (opsional)" defaultValue={editingCategory?.description ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <div className="flex items-center gap-3">
                <input type="number" name="sort_order" defaultValue={editingCategory?.sort_order ?? 0} className="h-10 w-24 rounded-xl border border-border bg-background px-3 text-sm" />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={editingCategory?.is_active ?? true} className="h-4 w-4 accent-primary" /> Aktif</label>
              </div>
              <div className="flex items-center gap-2">
                <button type="submit" className="h-10 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90">{editingCategory ? "Simpan perubahan" : "Simpan kategori"}</button>
                {editingCategory && <Link href="/admin/inventory?tab=categories" className="flex h-10 items-center rounded-xl border border-border px-4 text-sm font-semibold text-muted-foreground hover:bg-secondary">Batal</Link>}
              </div>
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
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/inventory?tab=categories&edit=${c.id}`} className="text-xs font-semibold text-primary hover:underline">Edit</Link>
                    <form action={deleteCategoryAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <button type="submit" className="text-xs font-semibold text-destructive hover:underline">Hapus</button>
                    </form>
                  </div>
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
            <h2 className="text-sm font-semibold text-foreground">{editingBike ? "Edit sepeda" : "Tambah sepeda"}</h2>
            <form key={editingBike?.id ?? "new"} action={saveBikeAction} className="mt-3 space-y-2">
              {editingBike && <input type="hidden" name="id" value={editingBike.id} />}
              <select name="category_id" required defaultValue={editingBike?.category_id ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none">
                <option value="">Pilih kategori</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input name="name" required placeholder="Nama sepeda" defaultValue={editingBike?.name ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <input name="slug" required placeholder="slug" defaultValue={editingBike?.slug ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <input name="description" placeholder="Deskripsi" defaultValue={editingBike?.description ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" name="hourly_rate" required placeholder="Tarif/jam" defaultValue={editingBike?.hourly_rate ?? ""} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
                <input type="number" name="stock" required min={0} defaultValue={editingBike?.stock ?? 1} placeholder="Stok unit" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none" />
              </div>
              <ImageUploadInput name="image_url" bucket="bike-images" label="Foto sepeda" defaultValue={editingBike?.image_url ?? null} />
              <fieldset className="rounded-xl border border-border p-3">
                <legend className="px-1 text-xs font-semibold text-muted-foreground">Spesifikasi (opsional)</legend>
                <div className="grid grid-cols-2 gap-2">
                  <input name="spec_frame" placeholder="Rangka" defaultValue={specValue("frame")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                  <input name="spec_gear" placeholder="Transmisi" defaultValue={specValue("gear")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                  <input name="spec_brake" placeholder="Rem" defaultValue={specValue("brake")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                  <input name="spec_wheel" placeholder="Ukuran Roda" defaultValue={specValue("wheel")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                  <input name="spec_motor" placeholder="Motor" defaultValue={specValue("motor")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                  <input name="spec_battery" placeholder="Baterai" defaultValue={specValue("battery")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                  <input name="spec_suspension" placeholder="Suspensi" defaultValue={specValue("suspension")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                  <input name="spec_weight" placeholder="Berat" defaultValue={specValue("weight")} className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-primary/40 focus:outline-none" />
                </div>
              </fieldset>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={editingBike?.is_active ?? true} className="h-4 w-4 accent-primary" /> Aktif</label>
              <div className="flex items-center gap-2">
                <button type="submit" className="h-10 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90">{editingBike ? "Simpan perubahan" : "Simpan sepeda"}</button>
                {editingBike && <Link href="/admin/inventory?tab=bikes" className="flex h-10 items-center rounded-xl border border-border px-4 text-sm font-semibold text-muted-foreground hover:bg-secondary">Batal</Link>}
              </div>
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
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/inventory?tab=bikes&edit=${b.id}`} className="text-xs font-semibold text-primary hover:underline">Edit</Link>
                    <form action={deleteBikeAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <button type="submit" className="text-xs font-semibold text-destructive hover:underline">Hapus</button>
                    </form>
                  </div>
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
