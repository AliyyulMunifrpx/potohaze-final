import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// -> [{ id, bank_name, account_number, account_name, sort_order, created_at, updated_at }]
// Urut sort_order lalu waktu dibuat. Tanpa paging. Maksimal 10 rekening per user.
export async function fetchBankAccounts() {
  const res = await api.get("/bank-accounts");
  return res.data.data;
}

// payload: { bank_name, account_number, account_name, sort_order? }
export async function createBankAccount(payload) {
  const res = await api.post("/bank-accounts", payload);
  return res.data.data;
}

// payload: field yang berubah saja
export async function updateBankAccount({ id, payload }) {
  const res = await api.patch(`/bank-accounts/${id}`, payload);
  return res.data.data;
}

export async function deleteBankAccount({ id }) {
  const res = await api.delete(`/bank-accounts/${id}`);
  return res.data;
}
