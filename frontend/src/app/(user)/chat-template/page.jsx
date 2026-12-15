"use client";

import { useEffect, useMemo, useState } from "react";
import TableSection from "../../../components/table-section.jsx";
import DataTable from "../../../components/data-table.jsx";
import QueryState from "../../../components/query-state.jsx";
import UniversalTag from "../../../components/tag.jsx";
import Button from "../../../components/button.jsx";
import ChatTemplateFormModal from "../../../components/user/chat-template-form-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { useChatTemplates } from "../../../features/user/chat-template/hooks.js";
import {
  KIND_LABELS,
  kindLabel,
  isBuiltInTemplate,
} from "../../../features/user/chat-template/utils.js";

const KIND_OPTIONS = Object.entries(KIND_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export default function ChatTemplatePage() {
  const [filters, setFilters] = useState({ kind: "", search: "" });

  // template = null & initial = null -> buat baru
  // template terisi                  -> ubah
  // initial terisi                   -> salin (buat baru dengan isi awal)
  const [form, setForm] = useState({
    open: false,
    template: null,
    initial: null,
  });

  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value }));

  const { data, isLoading, isFetching, error, refetch } = useChatTemplates(
    filters.kind ? { kind: filters.kind } : {},
  );

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const rows = useMemo(() => {
    const keyword = filters.search.trim().toLowerCase();
    if (!keyword) return data ?? [];

    return (data ?? []).filter((template) =>
      template.name.toLowerCase().includes(keyword),
    );
  }, [data, filters.search]);

  const openCreate = () =>
    setForm({ open: true, template: null, initial: null });
  const openEdit = (template) =>
    setForm({ open: true, template, initial: null });
  // Template bawaan tidak bisa diubah, jadi disalin jadi template baru
  const openCopy = (template) =>
    setForm({
      open: true,
      template: null,
      initial: {
        kind: template.kind,
        name: `${template.name} (salinan)`,
        body: template.body,
      },
    });
  const closeForm = () => setForm((prev) => ({ ...prev, open: false }));

  const columns = [
    {
      header: "Nama",
      align: "left",
      primary: true, // judul card di mobile
      render: (row) => (
        <span className="font-medium">
          {row.name}
          {isBuiltInTemplate(row) && (
            <span className="ml-2 text-xs font-normal text-secondary/50">
              Bawaan
            </span>
          )}
        </span>
      ),
    },
    {
      header: "Jenis",
      align: "left",
      render: (row) => kindLabel(row.kind),
    },
    {
      header: "Isi",
      align: "left",
      className: "max-w-xs",
      hideOnMobile: true,
      render: (row) => (
        <span className="line-clamp-2 whitespace-pre-line text-secondary/70">
          {row.body}
        </span>
      ),
    },
    {
      header: "Status",
      render: (row) => (
        <UniversalTag {...(row.is_active !== false ? { success: true } : {})}>
          {row.is_active !== false ? "Aktif" : "Nonaktif"}
        </UniversalTag>
      ),
    },
    {
      header: "Aksi",
      actions: true,
      render: (row) =>
        isBuiltInTemplate(row) ? (
          <Button secondary label="Salin" onClick={() => openCopy(row)} />
        ) : (
          <Button secondary label="Ubah" onClick={() => openEdit(row)} />
        ),
    },
  ];

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <TableSection
        filters={[
          {
            type: "select",
            name: "kind",
            value: filters.kind,
            onChange: setFilter("kind"),
            placeholder: "Semua Jenis",
            options: KIND_OPTIONS,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama template ....",
        }}
      >
        <QueryState
          isLoading={isLoading}
          data={data}
          onRetry={refetch}
          retrying={isFetching}
          message="Data template tidak bisa dimuat."
        >
          {() =>
            rows.length === 0 ? (
              <p className="py-10 text-center text-secondary/70">
                {filters.search || filters.kind
                  ? "Tidak ada template yang cocok."
                  : "Belum ada template."}
              </p>
            ) : (
              <div
                className={
                  isFetching ? "opacity-60 transition-opacity" : undefined
                }
              >
                <DataTable
                  accentHeader
                  columns={columns}
                  data={rows}
                  rowKey={(row) => row.id}
                />
              </div>
            )
          }
        </QueryState>
      </TableSection>

      <ChatTemplateFormModal
        open={form.open}
        onClose={closeForm}
        template={form.template}
        initial={form.initial}
      />
    </div>
  );
}
