export const emptyToNull = (v) => (v === "" || v === undefined ? null : v);
export const cleanPhone = (v) => String(v).replace(/[\s\-()]/g, "");
