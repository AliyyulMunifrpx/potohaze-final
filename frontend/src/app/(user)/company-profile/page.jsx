"use client";

// Taruh sebagai app/.../compro/page.jsx (halaman "Website" untuk fotografer)
// Jumlah "../" di import mengikuti kedalaman folder (3 tingkat seperti halaman kolase); sesuaikan.
//
// Alur: belum punya compro -> pilih template -> buat -> editor -> simpan draft -> publish.
// Alamat publik = slug akun, diatur di halaman Bisnis (bukan di sini). Halaman ini hanya menampilkannya.
// Editor: EDITOR VISUAL saja, yaitu halaman asli dengan pensil di tiap elemen dan panel edit di samping.
// (Template yang komponennya belum punya `inlineEditable` otomatis memakai formulir dari schema, tanpa tombol pilihan.)
// Template terkunci (PRO) tetap tampil; memilihnya mengarah ke halaman upgrade.
// Satu tombol "Kelola website" di header membuka modal berisi: ganti template, alamat (hanya tampil), turunkan halaman, hapus.
// Ganti template: isian yang key + tipenya sama dipindahkan, sisanya dilaporkan dulu lewat konfirmasi.
// Turunkan dan hapus tetap boleh saat akun terkunci.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RiLockFill } from "react-icons/ri";
import Button from "../../../components/button.jsx";
import ConfirmModal from "../../../components/confirm-modal.jsx";
import ResponsiveModal from "../../../components/responsive-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import CollageTemplateCard from "../../../components/collage-template-card.jsx";
import { toList } from "../../../lib/to-list.js";
import { COMPRO_TEMPLATES } from "../../../components/compro/templates/index.js";
import ComproFieldForm from "../../../components/user/compro/compro-field-form.jsx";
import ComproVisualEditor from "../../../components/user/compro/compro-visual-editor.jsx";
import { AssetUrlContext } from "../../../components/user/compro/compro-image-field.jsx";
import {
  cleanContent,
  describePath,
  migrateContent,
  parseContentErrors,
  setIn,
} from "../../../components/user/compro/compro-content-model.js";
import { usePackages } from "../../../features/user/package/hooks.js";
import { useBookingForm } from "../../../features/user/booking-form/hooks.js";
import { useBusiness } from "../../../features/user/business/hooks.js";
import {
  fetchComproTemplate,
  useComproTemplates,
  useCreateCompro,
  useDeleteCompro,
  useMyCompro,
  usePublishCompro,
  useUnpublishCompro,
  useUpdateCompro,
} from "../../../features/user/compro/user-hooks.js";
import UniversalTag from "../../../components/tag.jsx";
import { refreshCompro } from "../../actions.js";

const UPGRADE_HREF = "/pricing"; // GANTI ke halaman upgrade / pilih plan di proyekmu
const BUSINESS_HREF = "/business"; // GANTI ke halaman Bisnis (tempat mengatur slug) di proyekmu
const NO_ERRORS = { errors: new Map(), list: [] };

// ---------------------------------------------------------------------------
// Pemilih template (dipakai saat membuat dan saat mengganti template)
// ---------------------------------------------------------------------------

function TemplateChooser({ title, currentId, busyId, onChoose, onCancel }) {
  const router = useRouter();
  const { data, isLoading, isFetching, error, refetch } = useComproTemplates();

  useEffect(() => {
    if (error) notify.error(normalizeApiError(error).message);
  }, [error]);

  const templates = data?.data ?? [];

  return (
    <div className="flex min-h-full w-full flex-col gap-4 bg-surface">
      <div className="flex items-center justify-between gap-2">
        {onCancel && (
          <div className="w-full max-w-[160px]">
            <Button
              type="button"
              secondary
              label="Batal"
              disabled={Boolean(busyId)}
              onClick={onCancel}
            />
          </div>
        )}
      </div>

      {isLoading ? (
        <div
          className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-busy="true"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-xl bg-secondary/10"
            />
          ))}
        </div>
      ) : !data ? (
        <div className="flex flex-col items-center gap-4 py-10">
          <p className="text-secondary/70">
            Daftar template tidak bisa dimuat.
          </p>
          <div className="w-full max-w-xs">
            <Button
              type="button"
              label="Coba Lagi"
              disabled={isFetching}
              onClick={() => refetch()}
            />
          </div>
        </div>
      ) : templates.length === 0 ? (
        <p className="py-10 text-center text-secondary/70">
          Belum ada template tersedia.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-4">
          {templates.map((t) => {
            const isCurrent = t.id === currentId;
            return (
              <CollageTemplateCard
                key={t.id}
                template={t}
                subtitle={t.description || "Template website"}
                media={
                  t.preview_url ? (
                    <img
                      src={t.preview_url}
                      alt={t.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-secondary/40">
                      Belum ada pratinjau
                    </div>
                  )
                }
                overlay={
                  t.locked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-secondary/40">
                      <RiLockFill className="text-4xl text-surface" />
                    </div>
                  )
                }
                actions={
                  <Button
                    type="button"
                    className="w-full"
                    label={
                      t.locked
                        ? "Buka dengan PRO"
                        : isCurrent
                          ? "Sedang dipakai"
                          : busyId === t.id
                            ? "Memuat..."
                            : "Pilih"
                    }
                    disabled={isCurrent || Boolean(busyId)}
                    onClick={() =>
                      t.locked ? router.push(UPGRADE_HREF) : onChoose(t)
                    }
                  />
                }
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Belum punya compro: pilih template -> buat
// ---------------------------------------------------------------------------

function CreateFlow() {
  const router = useRouter();
  const [chosen, setChosen] = useState(null);
  const [error, setError] = useState(null); // { message, needSlug }
  const { data: business } = useBusiness();
  const { mutateAsync: createCompro, isPending } = useCreateCompro();

  if (!chosen) {
    return <TemplateChooser onChoose={setChosen} />;
  }

  const slug = business?.slug ?? null;

  const submit = async () => {
    if (isPending) return;
    setError(null);
    try {
      await createCompro({ template_id: chosen.id });
      notify.success("Website dibuat");
      // halaman otomatis berganti ke editor karena data compro dimuat ulang
    } catch (err) {
      const api = normalizeApiError(err);
      setError({
        message: api.message,
        needSlug: api.code === "PUBLIC_SLUG_REQUIRED",
      });
      notify.error(api.message);
    }
  };

  return (
    <div className="flex h-fit w-full max-w-xl flex-col gap-4 bg-primary p-4 rounded-xl">
      <p className="text-2xl font-semibold text-secondary">Buat website</p>
      <p className="text-secondary/70">
        Template dipilih:{" "}
        <span className="font-medium text-secondary">{chosen.name}</span>
      </p>
      {slug ? (
        <p className="text-sm text-secondary/70">
          Alamat websitemu:{" "}
          <span className="font-medium text-secondary">/{slug}</span>. Alamat
          ini sama dengan alamat form booking dan diatur di halaman Bisnis.
        </p>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl bg-accent/10 p-3 text-sm text-secondary">
          <p>
            Alamat websitemu belum diatur. Kamu tetap bisa membuat dan mengisi
            website, tapi baru bisa tayang setelah alamatnya diatur di halaman
            Bisnis.
          </p>
          <div className="max-w-[220px]">
            <Button
              type="button"
              secondary
              label="Atur di halaman Bisnis"
              onClick={() => router.push(BUSINESS_HREF)}
            />
          </div>
        </div>
      )}
      {error && (
        <div className="flex flex-col gap-2 text-sm text-destructive">
          <p>{error.message}</p>
          {error.needSlug && (
            <div className="max-w-[220px]">
              <Button
                type="button"
                label="Atur di halaman Bisnis"
                onClick={() => router.push(BUSINESS_HREF)}
              />
            </div>
          )}
        </div>
      )}
      <div className="flex w-full gap-3">
        <Button
          type="button"
          className="w-full whitespace-nowrap"
          label={isPending ? "Membuat..." : "Buat Website"}
          disabled={isPending}
          onClick={submit}
        />

        <Button
          type="button"
          secondary
          className="w-full"
          label="Batal"
          onClick={() => setChosen(null)}
          disabled={isPending}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------

function ProfileEditor({ profile }) {
  const router = useRouter();
  const schema = profile.template?.schema;
  const locked = Boolean(profile.locked);

  const [content, setContent] = useState(() => profile.content ?? {});
  const [savedSnap, setSavedSnap] = useState(() =>
    JSON.stringify(cleanContent(schema, profile.content)),
  );
  // isi terakhir yang tersimpan di server; tujuan kembali kalau perubahan dibatalkan
  const [savedContent, setSavedContent] = useState(() => profile.content ?? {});
  const [editorKey, setEditorKey] = useState(0); // naik saat batal: editor dibuat ulang (panel tertutup)
  const [discardConfirm, setDiscardConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState(NO_ERRORS);
  const [urls, setUrls] = useState(() => profile.assets ?? {});
  const [switching, setSwitching] = useState(false);
  const [switchBusyId, setSwitchBusyId] = useState(null);
  const [pendingSwitch, setPendingSwitch] = useState(null);
  const [confirm, setConfirm] = useState(null); // "unpublish" | "delete" | null
  const [manageOpen, setManageOpen] = useState(false);

  // Editor visual hanya untuk template yang komponennya mendukung; selebihnya formulir.
  const Template = COMPRO_TEMPLATES[profile.template?.key];
  const canVisual = Boolean(Template?.inlineEditable);

  // Paket dan form booking di tampilan diambil dari data Paket dan Pengaturan Form, bukan diisi di compro.
  const { data: packagesData } = usePackages();
  const { data: bookingFormData } = useBookingForm();
  // slug akun = alamat publik (diatur di halaman Bisnis). Fallback ke slug di respons compro kalau ada.
  const { data: business } = useBusiness();
  const publicSlug = business?.slug ?? profile.slug ?? null;
  const needsSlug = Boolean(business) && !business.slug; // akun sudah dimuat dan memang belum punya slug
  const publicPackages = useMemo(
    () =>
      toList(packagesData)
        .filter((p) => p.is_active !== false && p.show_public !== false)
        .sort((a, b) => a.price - b.price)
        .map(({ id, name, price, tag, items }) => ({
          id,
          name,
          price,
          tag: tag ?? null,
          items: items ?? [],
        })),
    [packagesData],
  );
  // slug form = slug akun; form baru ditampilkan kalau aktif dan alamatnya sudah ada
  const bookingForm =
    bookingFormData?.is_enabled && bookingFormData.slug
      ? { slug: bookingFormData.slug }
      : null;

  const { mutateAsync: unpublish } = useUnpublishCompro();
  const { mutateAsync: deleteCompro } = useDeleteCompro();
  const { mutateAsync: update, isPending: isSaving } = useUpdateCompro();
  const { mutateAsync: publish, isPending: isPublishing } = usePublishCompro();
  const busy = isSaving || isPublishing;

  const dirty = useMemo(
    () => JSON.stringify(cleanContent(schema, content)) !== savedSnap,
    [schema, content, savedSnap],
  );

  const assetCtx = useMemo(
    () => ({
      urls,
      remember: (id, url) => setUrls((prev) => ({ ...prev, [id]: url })),
    }),
    [urls],
  );

  // Kalau ada yang belum disimpan, jangan sampai hilang karena tab ditutup.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const handleChange = (path, value) => {
    setContent((prev) => setIn(prev, path, value));
    // error milik field yang sedang diedit dihapus supaya tidak menempel
    const key = path.join(".");
    if (fieldErrors.errors.has(key)) {
      setFieldErrors((prev) => {
        const errors = new Map(prev.errors);
        errors.delete(key);
        return { errors, list: prev.list.filter((e) => e.path !== key) };
      });
    }
  };

  const showError = (err) => {
    const parsed = parseContentErrors(err);
    setFieldErrors(parsed);
    notify.error(normalizeApiError(err).message);
  };

  const saveDraft = async () => {
    setFieldErrors(NO_ERRORS);
    const cleaned = cleanContent(schema, content);
    try {
      await update({ content: cleaned }); // PATCH harus membawa SELURUH isi
      setSavedSnap(JSON.stringify(cleaned));
      setSavedContent(cleaned);
      return true;
    } catch (err) {
      showError(err);
      return false;
    }
  };

  const handleSave = async () => {
    if (await saveDraft()) notify.success("Draft disimpan");
  };

  // Batal: buang semua perubahan yang belum disimpan, kembali ke isi tersimpan. Tidak ada request ke server.
  const handleDiscard = () => {
    setContent(savedContent);
    setFieldErrors(NO_ERRORS);
    setEditorKey((k) => k + 1);
    setDiscardConfirm(false);
  };

  // Publish memvalidasi draft di server, jadi perubahan lokal disimpan dulu.
  const handlePublish = async () => {
    if (dirty && !(await saveDraft())) return;
    try {
      await publish();
      notify.success("Website tayang");
      await refreshCompro(publicSlug);
    } catch (err) {
      showError(err);
    }
  };

  const confirmManage = async () => {
    const action = confirm;
    try {
      if (action === "unpublish") {
        await unpublish();
        notify.success("Halaman diturunkan");
        await refreshCompro(publicSlug);
      } else if (action === "delete") {
        await deleteCompro();
        notify.success("Website dihapus");
        await refreshCompro(publicSlug);

        // data dimuat ulang -> halaman berganti ke pemilih template
      }
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    }
    setConfirm(null);
  };

  // --- ganti template ---
  const chooseNewTemplate = async (t) => {
    setSwitchBusyId(t.id);
    try {
      const res = await fetchComproTemplate(t.id);
      const detail = res?.data ?? res;
      const { content: moved, dropped } = migrateContent(
        schema,
        content,
        detail.schema,
      );
      setPendingSwitch({ template: detail, content: moved, dropped });
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    } finally {
      setSwitchBusyId(null);
    }
  };

  const confirmSwitch = async () => {
    if (!pendingSwitch) return;
    try {
      await update({
        template_id: pendingSwitch.template.id,
        content: cleanContent(
          pendingSwitch.template.schema,
          pendingSwitch.content,
        ),
      });
      notify.success("Template diganti");
      setPendingSwitch(null);
      setSwitching(false);
      // data dimuat ulang -> editor dibuat ulang dengan template baru (lihat key di halaman)
    } catch (err) {
      notify.error(normalizeApiError(err).message);
      setPendingSwitch(null);
    }
  };

  if (switching) {
    return (
      <>
        <TemplateChooser
          title="Ganti template"
          currentId={profile.template.id}
          busyId={switchBusyId}
          onChoose={chooseNewTemplate}
          onCancel={() => setSwitching(false)}
        />
        <ConfirmModal
          open={Boolean(pendingSwitch)}
          onClose={() => setPendingSwitch(null)}
          title="Ganti template?"
          message={`Ganti ke "${pendingSwitch?.template.name ?? ""}". Isian yang key dan tipenya sama dipindahkan. ${
            pendingSwitch?.dropped.length
              ? `${pendingSwitch.dropped.length} isian tidak bisa dibawa dan akan hilang dari draft: ${pendingSwitch.dropped
                  .slice(0, 5)
                  .join(
                    ", ",
                  )}${pendingSwitch.dropped.length > 5 ? ", dan lainnya" : ""}. `
              : "Semua isian terbawa. "
          }Halaman yang sedang tayang tidak berubah sampai kamu publish lagi.`}
          confirmLabel="Ganti"
          onConfirm={confirmSwitch}
        />
      </>
    );
  }

  const canPublish =
    !locked &&
    !needsSlug &&
    (dirty || profile.has_unpublished_changes || !profile.is_published);

  return (
    <AssetUrlContext.Provider value={assetCtx}>
      <div className="flex min-h-full w-full flex-col gap-4 bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col">
            <p className="text-2xl font-semibold text-secondary">
              Atur Website
            </p>
            <p className="text-secondary/70">
              Template: {profile.template.name} · schema v
              {profile.template.schema_version}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 mr-auto ml-4 ">
            {profile.is_live ? (
              <UniversalTag success>Tayang</UniversalTag>
            ) : profile.is_published ? (
              <UniversalTag danger>
                Tidak tayang (website terkunci)
              </UniversalTag>
            ) : (
              <UniversalTag info>Belum tayang</UniversalTag>
            )}
            {dirty ? (
              <UniversalTag danger>Belum disimpan</UniversalTag>
            ) : profile.has_unpublished_changes ? (
              <UniversalTag warning>Draft belum dipublish</UniversalTag>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              label="Kelola website"
              disabled={busy}
              onClick={() => setManageOpen(true)}
            />
            {profile.is_live && (
              <Button
                href={`/${publicSlug}`}
                target="_blank"
                rel="noreferrer"
                label={"Buka website"}
              ></Button>
            )}
          </div>
        </div>

        {locked && (
          <div className="flex flex-col gap-3 rounded-xl bg-accent/10 p-4 text-secondary">
            <p>
              Template ini khusus PRO dan akunmu belum punya akses. Edit dan
              publish dikunci. Pilih template gratis atau perpanjang akses.
            </p>
            <div className="flex flex-wrap gap-2">
              <div>
                <Button
                  type="button"
                  label="Buka dengan PRO"
                  onClick={() => router.push(UPGRADE_HREF)}
                />
              </div>
              <div>
                <Button
                  type="button"
                  secondary
                  label="Pilih template gratis"
                  onClick={() => setSwitching(true)}
                />
              </div>
            </div>
          </div>
        )}

        {needsSlug && (
          <div className="flex flex-col gap-3 rounded-xl bg-accent/10 p-4 text-secondary">
            <p>
              Alamat website belum diatur, jadi website belum bisa tayang. Atur
              alamatnya di halaman Bisnis. Kamu tetap bisa mengisi dan menyimpan
              draft.
            </p>
            <div>
              <Button
                type="button"
                label="Atur di halaman Bisnis"
                onClick={() => router.push(BUSINESS_HREF)}
              />
            </div>
          </div>
        )}

        {profile.is_published && !profile.is_live && !locked && (
          <div className="rounded-xl bg-accent/10 p-4 text-secondary">
            Halaman publikmu sedang mati karena template yang tayang khusus PRO.
            Pindah ke template gratis lalu publish lagi, atau aktifkan kembali
            akses PRO.
          </div>
        )}

        {canVisual ? (
          <ComproVisualEditor
            key={editorKey}
            schema={schema}
            content={content}
            onChange={handleChange}
            errors={fieldErrors.errors}
            errorList={fieldErrors.list}
            Template={Template}
            assets={urls}
            publicPackages={publicPackages}
            bookingForm={bookingForm}
            disabled={locked}
          />
        ) : (
          <>
            {fieldErrors.list.length > 0 && (
              <div className="rounded-xl bg-destructive/10 p-4 text-destructive">
                <p className="font-medium">Ada isian yang perlu dibereskan:</p>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {fieldErrors.list.map((e) => (
                    <li key={e.path}>
                      {describePath(schema, e.path)}: {e.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ComproFieldForm
              key={editorKey}
              schema={schema}
              content={content}
              onChange={handleChange}
              errors={fieldErrors.errors}
              disabled={locked || busy}
            />
          </>
        )}

        <div className="sticky bottom-0 flex gap-3  bg-surface p-2 shadow-lg">
          <Button
            type="button"
            label={isPublishing ? "Memublikasikan..." : "Publish"}
            disabled={busy || !canPublish}
            onClick={handlePublish}
          />
          <Button
            type="button"
            secondary
            className="bg-primary"
            label={isSaving ? "Menyimpan..." : "Simpan Draft"}
            disabled={locked || busy || !dirty}
            onClick={handleSave}
          />
          <Button
            type="button"
            secondary
            className="bg-primary"
            label="Batal"
            disabled={locked || busy || !dirty}
            onClick={() => setDiscardConfirm(true)}
          />
        </div>

        <ResponsiveModal
          open={manageOpen}
          onClose={() => setManageOpen(false)}
          title="Kelola website"
        >
          <div className="flex flex-col gap-6 p-1">
            <section className="flex flex-col gap-2">
              <p className="text-lg font-semibold text-secondary">Template</p>
              <p className="text-sm text-secondary/70">
                Sekarang memakai {profile.template.name}. Isian yang key dan
                tipenya sama ikut dipindahkan.
              </p>
              <div className="max-w-[240px]">
                <Button
                  type="button"
                  label="Ganti template"
                  disabled={busy}
                  onClick={() => {
                    setManageOpen(false);
                    setSwitching(true);
                  }}
                />
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <p className="text-lg font-semibold text-secondary">Alamat</p>
              <p className="break-all text-secondary">
                {publicSlug ? `/${publicSlug}` : "Belum diatur"}
              </p>
              <p className="text-sm text-secondary/60">
                Alamat ini sama dengan alamat form booking dan diatur di halaman
                Bisnis.
                {profile.is_published &&
                  " Mengganti alamat mengubah URL publik, link lama jadi 404."}
              </p>
              <div className="max-w-[240px]">
                <Button
                  type="button"
                  secondary
                  className="bg-primary"
                  label="Ubah di halaman Bisnis"
                  onClick={() => router.push(BUSINESS_HREF)}
                />
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <p className="text-lg font-semibold text-secondary">
                Kelola halaman
              </p>
              {profile.is_published && (
                <div className="flex flex-col gap-1">
                  <div>
                    <Button
                      type="button"
                      secondary
                      className="bg-primary"
                      label="Turunkan halaman"
                      disabled={busy}
                      onClick={() => {
                        setManageOpen(false);
                        setConfirm("unpublish");
                      }}
                    />
                  </div>
                  <p className="text-sm text-secondary/60">
                    Halaman publik jadi 404. Draft tetap tersimpan, publish lagi
                    untuk menayangkan kembali.
                  </p>
                </div>
              )}
              <div className="flex flex-col gap-1">
                <div>
                  <Button
                    type="button"
                    secondary
                    label="Hapus website"
                    className="bg-red-500"
                    disabled={busy}
                    onClick={() => {
                      setManageOpen(false);
                      setConfirm("delete");
                    }}
                  />
                </div>
                <p className="text-sm text-secondary/60">
                  Draft dan versi tayang dihapus, alamat dilepas. Foto di galeri
                  tetap ada.
                </p>
              </div>
            </section>
          </div>
        </ResponsiveModal>

        <ConfirmModal
          open={discardConfirm}
          onClose={() => setDiscardConfirm(false)}
          title="Batalkan perubahan?"
          message="Semua perubahan yang belum disimpan dibuang dan isi kembali ke draft terakhir yang tersimpan."
          confirmLabel="Buang perubahan"
          onConfirm={handleDiscard}
        />
        <ConfirmModal
          open={confirm === "unpublish"}
          onClose={() => setConfirm(null)}
          title="Turunkan halaman?"
          message={`Halaman /${publicSlug} tidak bisa dibuka lagi oleh klien sampai kamu publish ulang. Draft tidak hilang.`}
          confirmLabel="Turunkan"
          onConfirm={confirmManage}
        />
        <ConfirmModal
          open={confirm === "delete"}
          onClose={() => setConfirm(null)}
          title="Hapus website?"
          message={`Draft dan versi tayang dihapus permanen${
            dirty ? ". Perubahan yang belum disimpan juga hilang" : ""
          }. Foto di galeri tetap ada. Tindakan ini tidak bisa dibatalkan.`}
          confirmLabel="Hapus"
          onConfirm={confirmManage}
        />
      </div>
    </AssetUrlContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Halaman
// ---------------------------------------------------------------------------

export default function UserComproPage() {
  const { data, isLoading, isFetching, error, refetch } = useMyCompro();

  useEffect(() => {
    if (error) notify.error(normalizeApiError(error).message);
  }, [error]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 bg-surface" aria-busy="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse bg-secondary/10" />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <p className="text-secondary/70">Website tidak bisa dimuat.</p>
        <div className="w-full max-w-xs">
          <Button
            type="button"
            label="Coba Lagi"
            disabled={isFetching}
            onClick={() => refetch()}
          />
        </div>
      </div>
    );
  }

  const profile = data.data; // null = belum punya
  if (!profile) return <CreateFlow />;

  // key memuat id template: setelah ganti template, editor dibuat ulang dengan isi dan schema baru
  return (
    <ProfileEditor
      key={`${profile.id}:${profile.template?.id}`}
      profile={profile}
    />
  );
}
