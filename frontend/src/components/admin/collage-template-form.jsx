"use client";

// Taruh di components/collage/collage-template-form.jsx
// Form template yang dipakai bersama oleh halaman create dan edit.

import { useMemo, useState } from "react";
import Button from "../button.jsx";
import Input from "../input-field.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  useAdminCollageAssets,
  useUploadCollageAsset,
} from "../../features/user/collage/hooks.js";
import { useUndoableState } from "./use-undoable-state.js";
import { useCollageShortcuts } from "./use-collage-shortcuts.js";
import CollageSidePanel from "./collage-side-panel.jsx";
import { CollageInspector, LayersList } from "./collage-inspector.jsx";
import CollageCanvasEditor from "./collage-canvas-editor.jsx";
import { getInitialValues, renderCollageBlob } from "./collage-render.js";
import {
  THUMB_PREFIX,
  compileTemplate,
  getModelProblems,
  initialModel,
  newElement,
} from "./collage-editor-model.js";

const KEY_PATTERN = /^[a-z][a-z0-9-]{1,39}$/;
const THUMB_WIDTH = 600; // piksel; JPEG jauh di bawah batas 2 MB

const EMPTY_FORM = {
  key: "",
  name: "",
  description: "",
  previewUrl: "",
  sortOrder: "0",
  proRequired: false,
  isActive: true,
};

// Error API -> { message, detail } untuk kotak error di form.
// normalizeApiError hanya meneruskan `errors.detail`. Info letak salah dari validator
// (`details: { path, reason }` / `{ ids }`) dibaca langsung dari body. Lokasi persisnya di body
// kutebak: errors.details atau details. Cek responsnya di tab Network.
export function toServerError(err) {
  const apiError = normalizeApiError(err);
  const body = err?.response?.data;
  const d = body?.errors?.details ?? body?.details;
  const detail = d?.path
    ? `${d.path}: ${d.reason}`
    : Array.isArray(d?.ids)
      ? `id: ${d.ids.join(", ")}`
      : (apiError.detail ?? "");
  return { message: apiError.message, detail };
}

/**
 * props:
 *  - mode: "create" | "edit"
 *  - initial: { form: {...}, model } (untuk edit). Dibaca sekali saat pertama tampil.
 *  - warnings: string[] hal yang akan berubah/hilang saat impor (edit)
 *  - onSubmit(payload): payload sudah siap dikirim (create: ada `key`; edit: tanpa `key`)
 */
export default function CollageTemplateForm({
  mode = "create",
  initial,
  warnings = [],
  isPending = false,
  serverError = null,
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === "edit";
  const { data: assetsData } = useAdminCollageAssets();

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(initial?.form ?? {}),
  }));
  const [model, setModel, history] = useUndoableState(
    () => initial?.model ?? initialModel(),
  );
  const [selectedUid, setSelectedUid] = useState(
    () => model.elements[0]?.uid ?? null,
  );
  const [tab, setTab] = useState("props");
  const [sheetOpen, setSheetOpen] = useState(false); // hanya berpengaruh di HP

  const { duplicate } = useCollageShortcuts({
    model,
    setModel,
    selectedUid,
    onSelect: setSelectedUid,
    undo: history.undo,
    redo: history.redo,
  });

  const addElement = (type) => {
    const el = newElement(type, model);
    setModel((m) => ({ ...m, elements: [...m.elements, el] }), {
      checkpoint: true,
    });
    setSelectedUid(el.uid);
  };
  const [thumbBusy, setThumbBusy] = useState(false);
  const { mutate: uploadAsset } = useUploadCollageAsset();

  const setFormValue = (name) => (e) =>
    setForm((prev) => ({
      ...prev,
      [name]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const assets = useMemo(() => assetsData?.data ?? [], [assetsData]);

  // model editor (piksel) -> { fields, layout } (persen) sesuai format backend
  const compiled = useMemo(() => compileTemplate(model), [model]);
  const problems = useMemo(() => getModelProblems(model), [model]);

  // Untuk pratinjau: elemen `image` hanya punya `asset` (id) dan slot foto hanya punya `sample` (id),
  // jadi `url` / `sample_url`-nya diisi dari perpustakaan gambar (setelah disimpan, server yang mengisinya).
  const previewTemplate = useMemo(() => {
    const urlByAsset = Object.fromEntries(assets.map((a) => [a.id, a.url]));
    return {
      fields: compiled.fields,
      layout: {
        ...compiled.layout,
        elements: compiled.layout.elements.map((el) => {
          if (el.type === "image")
            return { ...el, url: urlByAsset[el.asset] ?? null };
          if (el.type === "photo") {
            return {
              ...el,
              sample_url: el.sample ? (urlByAsset[el.sample] ?? null) : null,
            };
          }
          return el;
        }),
      },
    };
  }, [compiled, assets]);

  const previewValues = useMemo(
    () => getInitialValues(previewTemplate),
    [previewTemplate],
  );

  // Render kolase dengan foto contoh tiap slot, unggah sebagai gambar, lalu isi `preview_url`.
  // Baru tersimpan ke template setelah tombol Simpan ditekan.
  const makeThumbnail = async () => {
    if (thumbBusy || isPending) return;
    if (!model.elements.some((el) => el.type === "photo" && el.sample)) {
      notify.error("Isi foto contoh minimal di satu slot dulu");
      return;
    }
    if (problems.length > 0) {
      notify.error(problems[0]);
      return;
    }

    setThumbBusy(true);
    try {
      const blob = await renderCollageBlob(previewTemplate, [], previewValues, {
        width: THUMB_WIDTH,
        type: "image/jpeg",
        quality: 0.85,
        useSamples: true,
      });
      const file = new File([blob], "thumbnail.jpg", { type: "image/jpeg" });
      const label = form.key.trim() || form.name.trim() || "template";

      uploadAsset(
        { name: `${THUMB_PREFIX}${label}`.slice(0, 100), file },
        {
          onSuccess: (res) => {
            const asset = res?.data ?? res;
            setForm((prev) => ({ ...prev, previewUrl: asset.url }));
            notify.success("Thumbnail dibuat. Simpan template supaya berlaku.");
          },
          onError: (err) => {
            const apiError = normalizeApiError(err);
            notify.error(apiError.message);
          },
          onSettled: () => setThumbBusy(false),
        },
      );
    } catch {
      setThumbBusy(false);
      // penyebab paling umum: gambar dari domain tanpa CORS membuat canvas "tainted"
      notify.error("Gagal membuat thumbnail");
    }
  };

  // Enter di kolom isian tidak boleh mengirim form (sering terjadi otomatis setelah mengetik angka).
  // Textarea tetap boleh Enter (baris baru), dan tombol Simpan tetap bekerja normal.
  const blockEnterSubmit = (e) => {
    if (
      e.key === "Enter" &&
      e.target.tagName === "INPUT" &&
      e.target.type !== "file"
    ) {
      e.preventDefault();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPending) return;

    const key = form.key.trim();
    const name = form.name.trim();
    const description = form.description.trim();
    const previewUrl = form.previewUrl.trim();

    if (!name || (!isEdit && !key)) {
      notify.error(isEdit ? "Nama wajib diisi" : "Key dan nama wajib diisi");
      return;
    }
    if (!isEdit && !KEY_PATTERN.test(key)) {
      notify.error(
        "Key: huruf kecil, angka, dan strip (-), diawali huruf, 2-40 karakter",
      );
      return;
    }
    if (problems.length > 0) {
      notify.error(problems[0]);
      return;
    }

    const common = {
      name,
      pro_required: form.proRequired,
      is_active: form.isActive,
      sort_order: Number.parseInt(form.sortOrder, 10) || 0,
      fields: compiled.fields,
      layout: compiled.layout,
    };

    // Edit: `key` tidak boleh dikirim; "" mengosongkan description / preview_url.
    // Create: kolom kosong cukup dihilangkan.
    const payload = isEdit
      ? { ...common, description, preview_url: previewUrl }
      : {
          key,
          ...common,
          ...(description && { description }),
          ...(previewUrl && { preview_url: previewUrl }),
        };

    onSubmit(payload);
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={blockEnterSubmit}
      noValidate
      className="flex h-[calc(100dvh-6rem)] min-h-[34rem] flex-col overflow-hidden rounded-2xl border border-secondary/20 bg-surface"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-secondary/20 px-3 py-2">
        <Button
          type="button"
          secondary
          label="↶"
          aria-label="Urungkan (Ctrl+Z)"
          className="px-3 py-2 text-sm"
          disabled={!history.canUndo}
          onClick={history.undo}
        />
        <Button
          type="button"
          secondary
          label="↷"
          aria-label="Ulangi (Ctrl+Shift+Z)"
          className="px-3 py-2 text-sm"
          disabled={!history.canRedo}
          onClick={history.redo}
        />
        <Button
          type="button"
          secondary
          label="Batal"
          className="px-4 py-2 text-sm"
          disabled={isPending}
          onClick={onCancel}
        />
        <Button
          type="submit"
          className="px-4 py-2 text-sm"
          label={
            isPending ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan"
          }
          disabled={isPending}
        />
      </header>

      {(serverError || problems.length > 0) && (
        <div className="shrink-0 border-b border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {serverError ? (
            <>
              <span className="font-medium">{serverError.message}</span>
              {serverError.detail && (
                <span className="ml-2 font-mono text-xs">
                  {serverError.detail}
                </span>
              )}
            </>
          ) : (
            <span>
              {problems[0]}
              {problems.length > 1 &&
                ` (+${problems.length - 1} lagi di tab Template)`}
            </span>
          )}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="min-h-0 flex-1 p-1 sm:p-2">
          {" "}
          <CollageCanvasEditor
            model={model}
            setModel={setModel}
            previewTemplate={previewTemplate}
            previewValues={previewValues}
            selectedUid={selectedUid}
            onDuplicate={duplicate}
            onSelect={setSelectedUid}
            onAdd={addElement}
          />
        </main>

        <CollageSidePanel
          tab={tab}
          onTab={setTab}
          open={sheetOpen}
          onToggle={() => setSheetOpen((o) => !o)}
          badge={{ template: problems.length }}
        >
          {tab === "props" && (
            <CollageInspector
              model={model}
              setModel={setModel}
              selectedUid={selectedUid}
              assets={assets}
              templateLabel={form.key.trim() || form.name.trim()}
            />
          )}

          {tab === "layers" && (
            <LayersList
              model={model}
              setModel={setModel}
              selectedUid={selectedUid}
              onSelect={setSelectedUid}
            />
          )}

          {tab === "template" && (
            <div className="flex flex-col gap-3 p-4">
              <Input
                name="key"
                label={
                  isEdit
                    ? "Key (tidak bisa diubah)"
                    : "Key (tidak bisa diubah setelah dibuat)"
                }
                placeholder="wisuda-3"
                value={form.key}
                onChange={setFormValue("key")}
                disabled={isPending || isEdit}
              />
              <Input
                name="name"
                label="Nama"
                placeholder="Wisuda 3 Foto"
                value={form.name}
                onChange={setFormValue("name")}
                disabled={isPending}
              />
              <Input
                name="description"
                label="Deskripsi (opsional)"
                placeholder="Satu foto besar dan dua foto kecil"
                value={form.description}
                onChange={setFormValue("description")}
                disabled={isPending}
              />
              <Input
                name="preview_url"
                label="URL thumbnail (opsional, bisa dibuat otomatis dari foto contoh)"
                placeholder="https://..."
                value={form.previewUrl}
                onChange={setFormValue("previewUrl")}
                disabled={isPending}
              />
              <Input
                type="number"
                name="sort_order"
                label="Urutan (kecil tampil duluan)"
                value={form.sortOrder}
                onChange={setFormValue("sortOrder")}
                disabled={isPending}
              />

              <label className="flex items-center gap-2 text-sm text-secondary">
                <input
                  type="checkbox"
                  checked={form.proRequired}
                  onChange={setFormValue("proRequired")}
                  disabled={isPending}
                />
                Khusus akun trial / PRO
              </label>
              <label className="flex items-center gap-2 text-sm text-secondary">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={setFormValue("isActive")}
                  disabled={isPending}
                />
                Aktif (tampil ke user)
              </label>

              {warnings.length > 0 && (
                <div className="rounded-xl border border-secondary/30 bg-secondary/5 p-3 text-sm text-secondary">
                  <p className="font-medium">
                    Bagian ini berubah kalau disimpan lewat editor:
                  </p>
                  <ul className="mt-1 list-disc pl-5">
                    {warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {problems.length > 0 && (
                <ul className="list-disc rounded-xl border border-destructive/30 bg-destructive/5 p-3 pl-6 text-sm text-destructive">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}

              <div className="flex flex-col gap-3 rounded-2xl bg-primary p-3">
                <p className="text-xs text-secondary/70">
                  Thumbnail daftar user dibuat dari foto contoh tiap slot (isi
                  di panel Properti, di dalam elemen Foto).
                </p>
                <Button
                  type="button"
                  className="w-full"
                  onClick={makeThumbnail}
                  disabled={thumbBusy || isPending}
                  label={
                    thumbBusy
                      ? "Membuat thumbnail..."
                      : "Jadikan thumbnail daftar user"
                  }
                />
                {form.previewUrl && (
                  <img
                    src={form.previewUrl}
                    alt="Thumbnail template"
                    crossOrigin="anonymous"
                    className="max-h-40 w-auto self-start rounded-xl border border-secondary/30"
                  />
                )}
              </div>

              <p className="text-xs text-secondary/60">
                Kanvas: seret untuk memindah, handle untuk ubah ukuran (Shift di
                sudut = rasio tetap), bulatan atas untuk memutar (Shift = per
                15°). Alt saat menyeret mematikan snap. Ctrl/Cmd + Z urungkan,
                Shift+Z ulangi, C salin, X potong, V tempel, D duplikat. Panah
                menggeser 1 px (Shift = 10 px), Delete menghapus.
              </p>

              <details className="text-xs text-secondary">
                <summary className="cursor-pointer">
                  Lihat JSON hasil (yang dikirim ke backend)
                </summary>
                <pre className="mt-2 max-h-96 overflow-auto rounded-xl border border-secondary/30 p-3">
                  {JSON.stringify(
                    { fields: compiled.fields, layout: compiled.layout },
                    null,
                    2,
                  )}
                </pre>
              </details>
            </div>
          )}
        </CollageSidePanel>
      </div>
    </form>
  );
}
