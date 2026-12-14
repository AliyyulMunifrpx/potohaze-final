"use client";

// Taruh sebagai app/.../compro/page.jsx (halaman "Company Profile" untuk fotografer)
// Jumlah "../" di import mengikuti kedalaman folder (3 tingkat seperti halaman kolase); sesuaikan.
//
// Alur: belum punya compro -> pilih template -> isi slug -> editor (form dari schema) ->
// simpan draft -> publish. Template terkunci (PRO) tetap tampil; memilihnya mengarah ke halaman upgrade.
// Ganti template: isian yang key + tipenya sama dipindahkan, sisanya dilaporkan dulu lewat konfirmasi.
// Di bagian bawah editor: turunkan halaman (unpublish) dan hapus compro. Keduanya tetap boleh saat akun terkunci.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RiLockFill } from "react-icons/ri";
import Button from "../../../components/button.jsx";
import Input from "../../../components/input-field.jsx";
import ConfirmModal from "../../../components/confirm-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import CollageTemplateCard from "../../../components/collage-template-card.jsx";
import ComproFieldForm from "../../../components/user/compro-field-form.jsx";
import { AssetUrlContext } from "../../../components/user/compro-image-field.jsx";
import {
  cleanContent,
  describePath,
  migrateContent,
  parseContentErrors,
  setIn,
} from "../../../components/user/compro-content-model.js";
import {
  fetchComproTemplate,
  useComproTemplates,
  useCreateCompro,
  useDeleteCompro,
  useMyCompro,
  usePublishCompro,
  useUnpublishCompro,
  useUpdateCompro,
} from "../../../features/compro/user-hooks.js";

const UPGRADE_HREF = "/pricing"; // GANTI ke halaman upgrade / pilih plan di proyekmu
const SLUG_PATTERN = /^[a-z0-9-]{3,40}$/;
const NO_ERRORS = { errors: new Map(), list: [] };

const slugify = (v) => v.toLowerCase().replace(/[^a-z0-9-]/g, "");

function Chip({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-secondary/10 text-secondary",
    good: "bg-accent/20 text-secondary",
    bad: "bg-destructive/10 text-destructive",
  };
  return (
    <span className={`rounded-full px-3 py-1 text-sm ${tones[tone]}`}>
      {children}
    </span>
  );
}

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
        <p className="text-2xl font-semibold text-secondary">{title}</p>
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
                subtitle={t.description || "Template company profile"}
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
// Belum punya compro: pilih template -> isi slug -> buat
// ---------------------------------------------------------------------------

function CreateFlow() {
  const [chosen, setChosen] = useState(null);
  const [slug, setSlug] = useState("");
  const [slugError, setSlugError] = useState("");
  const { mutateAsync: createCompro, isPending } = useCreateCompro();

  if (!chosen) {
    return (
      <TemplateChooser
        title="Pilih template company profile"
        onChoose={setChosen}
      />
    );
  }

  const submit = async () => {
    if (isPending) return;
    if (!SLUG_PATTERN.test(slug)) {
      setSlugError(
        "Alamat 3-40 karakter: huruf kecil, angka, dan tanda hubung (-).",
      );
      return;
    }
    setSlugError("");
    try {
      await createCompro({ template_id: chosen.id, slug });
      notify.success("Company profile dibuat");
      // halaman otomatis berganti ke editor karena data compro dimuat ulang
    } catch (err) {
      const message = normalizeApiError(err).message;
      setSlugError(message);
      notify.error(message);
    }
  };

  return (
    <div className="flex min-h-full w-full max-w-md flex-col gap-4 bg-surface">
      <p className="text-2xl font-semibold text-secondary">
        Alamat company profile
      </p>
      <p className="text-secondary/70">
        Template:{" "}
        <span className="font-medium text-secondary">{chosen.name}</span>
      </p>
      <Input
        name="compro-slug"
        label="Alamat (slug)"
        placeholder="studio-hann"
        value={slug}
        onChange={(e) => setSlug(slugify(e.target.value))}
        disabled={isPending}
      />
      <p className="-mt-2 text-sm text-secondary/60">
        Halaman publikmu nanti ada di /{slug || "alamat-kamu"}. Huruf kecil,
        angka, dan tanda hubung, 3-40 karakter.
      </p>
      {slugError && <p className="text-sm text-destructive">{slugError}</p>}
      <div className="flex gap-3">
        <Button
          type="button"
          className="w-full"
          label={isPending ? "Membuat..." : "Buat Company Profile"}
          disabled={isPending}
          onClick={submit}
        />
        <Button
          type="button"
          secondary
          className="w-full"
          label="Ganti template"
          disabled={isPending}
          onClick={() => setChosen(null)}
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
  const [fieldErrors, setFieldErrors] = useState(NO_ERRORS);
  const [urls, setUrls] = useState(() => profile.assets ?? {});
  const [slug, setSlug] = useState(profile.slug);
  const [slugConfirm, setSlugConfirm] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [switchBusyId, setSwitchBusyId] = useState(null);
  const [pendingSwitch, setPendingSwitch] = useState(null);
  const [confirm, setConfirm] = useState(null); // "unpublish" | "delete" | null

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
      return true;
    } catch (err) {
      showError(err);
      return false;
    }
  };

  const handleSave = async () => {
    if (await saveDraft()) notify.success("Draft disimpan");
  };

  // Publish memvalidasi draft di server, jadi perubahan lokal disimpan dulu.
  const handlePublish = async () => {
    if (dirty && !(await saveDraft())) return;
    try {
      await publish();
      notify.success("Company profile tayang");
    } catch (err) {
      showError(err);
    }
  };

  const doSlugChange = async () => {
    try {
      await update({ slug });
      notify.success("Alamat diperbarui");
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    }
    setSlugConfirm(false);
  };

  const confirmManage = async () => {
    const action = confirm;
    try {
      if (action === "unpublish") {
        await unpublish();
        notify.success("Halaman diturunkan");
      } else if (action === "delete") {
        await deleteCompro();
        notify.success("Company profile dihapus");
        // data dimuat ulang -> halaman berganti ke pemilih template
      }
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    }
    setConfirm(null);
  };

  const slugChanged = slug !== profile.slug;
  const slugValid = SLUG_PATTERN.test(slug);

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
    (dirty || profile.has_unpublished_changes || !profile.is_published);

  return (
    <AssetUrlContext.Provider value={assetCtx}>
      <div className="flex min-h-full w-full flex-col gap-4 bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col">
            <p className="text-2xl font-semibold text-secondary">
              Company Profile
            </p>
            <p className="text-secondary/70">
              Template: {profile.template.name} · schema v
              {profile.template.schema_version}
            </p>
          </div>
          <div className="w-full max-w-[200px]">
            <Button
              type="button"
              secondary
              label="Ganti template"
              disabled={busy}
              onClick={() => setSwitching(true)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profile.is_live ? (
            <Chip tone="good">Tayang</Chip>
          ) : profile.is_published ? (
            <Chip tone="bad">Tidak tayang (template terkunci)</Chip>
          ) : (
            <Chip>Belum tayang</Chip>
          )}
          {dirty ? (
            <Chip tone="bad">Belum disimpan</Chip>
          ) : profile.has_unpublished_changes ? (
            <Chip>Draft belum dipublish</Chip>
          ) : null}
          {profile.is_live && (
            <a
              href={`/${profile.slug}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-secondary underline"
            >
              Buka halaman publik (/{profile.slug})
            </a>
          )}
        </div>

        {locked && (
          <div className="flex flex-col gap-3 rounded-xl bg-accent/10 p-4 text-secondary">
            <p>
              Template ini khusus PRO dan akunmu belum punya akses. Edit dan
              publish dikunci. Pilih template gratis atau perpanjang akses.
            </p>
            <div className="flex flex-wrap gap-2">
              <div className="w-full max-w-[200px]">
                <Button
                  type="button"
                  label="Buka dengan PRO"
                  onClick={() => router.push(UPGRADE_HREF)}
                />
              </div>
              <div className="w-full max-w-[200px]">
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

        {profile.is_published && !profile.is_live && !locked && (
          <div className="rounded-xl bg-accent/10 p-4 text-secondary">
            Halaman publikmu sedang mati karena template yang tayang khusus PRO.
            Pindah ke template gratis lalu publish lagi, atau aktifkan kembali
            akses PRO.
          </div>
        )}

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
          schema={schema}
          content={content}
          onChange={handleChange}
          errors={fieldErrors.errors}
          disabled={locked || busy}
        />

        <section className="flex max-w-md flex-col gap-3 rounded-2xl bg-primary p-4">
          <p className="text-xl font-semibold text-secondary">Alamat</p>
          <Input
            name="compro-slug"
            label="Alamat (slug)"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            disabled={locked || busy}
          />
          {profile.is_published && (
            <p className="text-sm text-secondary/60">
              Halaman ini sudah tayang. Mengganti alamat langsung mengubah URL
              publik, link lama jadi 404.
            </p>
          )}
          <div className="max-w-[200px]">
            <Button
              type="button"
              secondary
              label="Simpan alamat"
              disabled={locked || busy || !slugChanged || !slugValid}
              onClick={() =>
                profile.is_published ? setSlugConfirm(true) : doSlugChange()
              }
            />
          </div>
        </section>

        <section className="flex max-w-md flex-col gap-3 rounded-2xl bg-primary p-4">
          <p className="text-xl font-semibold text-secondary">Kelola</p>
          {profile.is_published && (
            <div className="flex flex-col gap-1">
              <div className="max-w-[240px]">
                <Button
                  type="button"
                  secondary
                  label="Turunkan halaman"
                  disabled={busy}
                  onClick={() => setConfirm("unpublish")}
                />
              </div>
              <p className="text-sm text-secondary/60">
                Halaman publik jadi 404. Draft tetap tersimpan, publish lagi
                untuk menayangkan kembali.
              </p>
            </div>
          )}
          <div className="flex flex-col gap-1">
            <div className="max-w-[240px]">
              <Button
                type="button"
                secondary
                label="Hapus company profile"
                className="bg-secondary/5 text-destructive"
                disabled={busy}
                onClick={() => setConfirm("delete")}
              />
            </div>
            <p className="text-sm text-secondary/60">
              Draft dan versi tayang dihapus, alamat dilepas. Foto di galeri
              tetap ada.
            </p>
          </div>
        </section>

        <div className="sticky bottom-2 flex gap-3 rounded-2xl bg-surface p-2 shadow-lg">
          <Button
            type="button"
            secondary
            className="w-full"
            label={isSaving ? "Menyimpan..." : "Simpan Draft"}
            disabled={locked || busy || !dirty}
            onClick={handleSave}
          />
          <Button
            type="button"
            className="w-full"
            label={isPublishing ? "Memublikasikan..." : "Publish"}
            disabled={busy || !canPublish}
            onClick={handlePublish}
          />
        </div>

        <ConfirmModal
          open={confirm === "unpublish"}
          onClose={() => setConfirm(null)}
          title="Turunkan halaman?"
          message={`Halaman /${profile.slug} tidak bisa dibuka lagi oleh klien sampai kamu publish ulang. Draft tidak hilang.`}
          confirmLabel="Turunkan"
          onConfirm={confirmManage}
        />
        <ConfirmModal
          open={confirm === "delete"}
          onClose={() => setConfirm(null)}
          title="Hapus company profile?"
          message={`Draft dan versi tayang dihapus permanen dan alamat /${profile.slug} dilepas${
            dirty ? ". Perubahan yang belum disimpan juga hilang" : ""
          }. Foto di galeri tetap ada. Tindakan ini tidak bisa dibatalkan.`}
          confirmLabel="Hapus"
          onConfirm={confirmManage}
        />

        <ConfirmModal
          open={slugConfirm}
          onClose={() => setSlugConfirm(false)}
          title="Ganti alamat?"
          message={`Alamat publik langsung berubah ke /${slug}. Link lama (/${profile.slug}) jadi tidak bisa dibuka.`}
          confirmLabel="Ganti"
          onConfirm={doSlugChange}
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
        <p className="text-secondary/70">Company profile tidak bisa dimuat.</p>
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
