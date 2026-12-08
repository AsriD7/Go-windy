import { ExternalLink, MapPin, Plus } from "lucide-react";
import {
  deleteLocationAction,
  saveLocationAction,
  toggleLocationStatusAction,
} from "@/actions/admin";
import { getLocations } from "@/lib/locations";

export const metadata = { title: "Lokasi & Hub Admin" };

export default async function AdminLocationsPage() {
  const { locations, isPreviewMode } = await getLocations();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Lokasi &amp; Hub
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola titik pengambilan dan pengembalian sepeda, jam operasional, serta status buka/tutup hub.
        </p>
      </div>

      {isPreviewMode && (
        <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          Mode pratinjau aktif â€” hubungkan Supabase dan jalankan migrasi untuk menyimpan perubahan lokasi.
        </p>
      )}

      {/* Form tambah hub baru */}
      <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Tambah lokasi hub baru</h2>
        </div>
        <form action={saveLocationAction} className="mt-3 space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="text-xs">
              <span className="font-medium text-muted-foreground">Nama Hub *</span>
              <input
                name="name"
                required
                placeholder="Hub Pantai Losari"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-muted-foreground">Kawasan / Area</span>
              <input
                name="area"
                placeholder="Anjungan City of Makassar"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-medium text-muted-foreground">Alamat Lengkap *</span>
            <input
              name="address"
              required
              placeholder="Jl. Penghibur No. 12, Kec. Ujung Pandang, Makassar"
              className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
            />
          </label>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="text-xs">
              <span className="font-medium text-muted-foreground">Patokan / Titik Temu</span>
              <input
                name="landmark"
                placeholder="Dekat Masjid Amirul Mukminin"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-muted-foreground">Jam Operasional</span>
              <input
                name="operating_hours"
                defaultValue="07:00 - 19:00 WITA"
                placeholder="06:00 - 21:00 WITA"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="text-xs sm:col-span-1">
              <span className="font-medium text-muted-foreground">Link Google Maps</span>
              <input
                name="maps_url"
                type="url"
                placeholder="https://maps.google.com/?q=..."
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-muted-foreground">Latitude</span>
              <input
                name="latitude"
                type="number"
                step="any"
                placeholder="-5.1436"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-muted-foreground">Longitude</span>
              <input
                name="longitude"
                type="number"
                step="any"
                placeholder="119.4079"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span>Urutan</span>
                <input
                  type="number"
                  name="sort_order"
                  defaultValue={locations.length + 1}
                  className="h-9 w-20 rounded-xl border border-border bg-background px-2.5 text-sm text-foreground"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  name="is_open"
                  defaultChecked
                  className="h-4 w-4 accent-primary"
                />
                Buka operasional
              </label>
            </div>
            <button
              type="submit"
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Tambah Hub
            </button>
          </div>
        </form>
      </section>

      {/* Daftar hub terdaftar */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Daftar Hub ({locations.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            {locations.filter((l) => l.is_open).length} buka /{" "}
            {locations.filter((l) => !l.is_open).length} tutup
          </span>
        </div>

        {locations.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            Belum ada lokasi hub terdaftar.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {loc.name}
                        </h3>
                        {loc.area && (
                          <p className="truncate text-xs text-muted-foreground">
                            {loc.area}
                          </p>
                        )}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        loc.is_open
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-destructive/15 text-destructive"
                      }`}
                    >
                      {loc.is_open ? "Buka" : "Tutup"}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">{loc.address}</p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-muted-foreground">
                    <span>Jam: {loc.operating_hours}</span>
                    {loc.landmark && <span>Patokan: {loc.landmark}</span>}
                    {loc.latitude !== null && loc.longitude !== null && (
                      <span className="font-mono">
                        {loc.latitude}, {loc.longitude}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <div className="flex items-center gap-2">
                    {loc.maps_url && (
                      <a
                        href={loc.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground hover:bg-secondary"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Maps
                      </a>
                    )}
                    <form action={toggleLocationStatusAction}>
                      <input type="hidden" name="id" value={loc.id} />
                      <input
                        type="hidden"
                        name="next_is_open"
                        value={loc.is_open ? "false" : "true"}
                      />
                      <button
                        type="submit"
                        className="h-8 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground hover:bg-secondary"
                      >
                        {loc.is_open ? "Tutup Hub" : "Buka Hub"}
                      </button>
                    </form>
                  </div>

                  <form action={deleteLocationAction}>
                    <input type="hidden" name="id" value={loc.id} />
                    <button
                      type="submit"
                      className="text-xs font-semibold text-destructive hover:underline"
                    >
                      Hapus
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
