"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Button from "../button.jsx";
import notify from "../../lib/notify.js";
import {
  isFileSystemAccessSupported,
  pickSourceDirectory,
  pickDestinationDirectory,
  scanDirectory,
  matchSelection,
  buildReport,
  buildFolderName,
  ensureSubfolder,
  copyMatches,
} from "../../lib/raw-grouping.js";

const noSubscribe = () => () => {};

export default function RawGroupingPanel({ items, clientName }) {
  const supported = useSyncExternalStore(
    noSubscribe,
    isFileSystemAccessSupported,
    () => false,
  );
  const [entries, setEntries] = useState(null);
  const [busy, setBusy] = useState(null); // null | "scan" | "copy"
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState(null);
  const abortRef = useRef(null);

  // Hentikan proses kalau modal ditutup.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Dihitung ulang otomatis kalau pilihan klien berubah.
  const match = useMemo(
    () => (entries ? matchSelection(items, entries) : null),
    [items, entries],
  );

  const run = async (kind, task) => {
    abortRef.current = new AbortController();
    setBusy(kind);
    setProgress("");
    try {
      await task(abortRef.current.signal);
    } catch (error) {
      if (error?.name !== "AbortError") {
        notify.error(
          kind === "scan"
            ? "Folder tidak bisa dibaca. Coba pilih ulang."
            : "Tidak bisa menyalin ke folder itu. Pilih folder lain.",
        );
      }
    } finally {
      setBusy(null);
    }
  };

  const handleScan = async () => {
    const source = await pickSourceDirectory().catch(() => {
      notify.error("Folder itu tidak bisa dibuka. Pilih folder lain.");
      return null;
    });
    if (!source) return;
    setEntries(null);
    setResult(null);
    await run("scan", async (signal) => {
      const found = await scanDirectory(source, {
        signal,
        onProgress: (p) =>
          setProgress(
            `${p.files} file diperiksa, ${p.found} RAW/XMP ditemukan`,
          ),
      });
      setEntries(found);
    });
  };

  const handleCopy = async () => {
    const parent = await pickDestinationDirectory().catch(() => {
      notify.error("Folder itu tidak bisa dibuka. Pilih subfolder lain.");
      return null;
    });
    if (!parent) return;
    setResult(null);
    await run("copy", async (signal) => {
      const folder = await ensureSubfolder(
        parent,
        buildFolderName([clientName, "Pilihan klien"]),
      );
      const done = await copyMatches(folder, match, {
        signal,
        onProgress: (p) =>
          setProgress(`Menyalin ${p.done} dari ${p.total} file`),
      });
      setResult({ ...done, folder: folder.name });
    });
  };

  if (!supported) {
    return (
      <p className="text-xs text-secondary/60">
        Untuk mengumpulkan file RAW dari komputer, buka halaman ini di Chrome
        atau Edge desktop.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2 border-t border-secondary/15 pt-3">
      <p className="text-sm font-medium">Kumpulkan RAW dari komputer</p>
      <p className="text-xs text-secondary/60">
        File disalin di komputer Anda, tidak ada yang diunggah. File asli tidak
        diubah.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          secondary
          className="py-2"
          label={entries ? "Ganti folder RAW" : "Pilih folder RAW"}
          disabled={busy !== null}
          onClick={handleScan}
        />
        {match?.matched.length > 0 && (
          <Button
            type="button"
            className="py-2"
            label="Salin ke folder..."
            disabled={busy !== null}
            onClick={handleCopy}
          />
        )}
        {busy && (
          <Button
            type="button"
            secondary
            className="py-2"
            label="Batal"
            onClick={() => abortRef.current?.abort()}
          />
        )}
      </div>

      {busy && (
        <p role="status" className="text-sm">
          {progress || "Memproses..."}
        </p>
      )}

      {match && !busy && (
        <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-secondary/15 p-3 font-sans text-xs">
          {buildReport(match)}
        </pre>
      )}

      {result && (
        <div role="status" className="text-sm">
          <p>
            {result.cancelled ? "Dibatalkan. " : "Selesai. "}
            {result.copied.length} file disalin ke folder “{result.folder}”,{" "}
            {result.skippedExisting.length} sudah ada, {result.failed.length}{" "}
            gagal.
          </p>
          {result.failed.map((f) => (
            <p key={f.path} className="break-all text-xs">
              {f.path}: {f.error}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
