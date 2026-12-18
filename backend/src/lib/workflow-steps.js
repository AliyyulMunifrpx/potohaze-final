// Tahap kerja satu booking (`workflowBooking`): ada dua macam.
//   - dari template : `workflow_id` terisi (tahap milik user yang disalin ke tiap booking). `name` boleh diisi untuk
//                     mengganti nama di booking itu saja; kosong = ikut nama template.
//   - custom        : `workflow_id` null, `name` wajib. Khusus satu booking, nggak masuk template.
// Urutan tahap ditentukan `order` di baris booking itu sendiri (disalin dari template saat booking dibuat, lalu bisa
// diurutkan ulang per booking), BUKAN `workflow.order` milik template.

export const MAX_STEPS_PER_BOOKING = 50;

export const stepSelect = {
  id: true,
  name: true,
  order: true,
  workflow_id: true,
  deadline: true,
  finish_at: true,
  workflow: { select: { id: true, name: true, order: true } },
};

// urut `order`, lalu id supaya urutan selalu pasti walau ada nilai `order` yang sama
export const byStepOrder = (a, b) => a.order - b.order || String(a.id).localeCompare(String(b.id));

// nama yang tampil: nama khusus booking kalau ada, kalau nggak nama template
export const stepName = (r) => r.name ?? r.workflow?.name ?? null;

export const presentStep = (r) => ({
  id: r.id,
  name: stepName(r),
  order: r.order,
  is_custom: r.workflow_id === null,
  deadline: r.deadline,
  finish_at: r.finish_at,
  workflow: r.workflow ? { id: r.workflow.id, name: r.workflow.name, order: r.workflow.order } : null,
});
