import { ResponseError } from "../error/response-error.js";
import { findUnknownPlaceholders } from "./chat-template-render.js";

export const chatTemplateSelect = {
  id: true,
  user_id: true,
  kind: true,
  name: true,
  body: true,
  is_active: true,
  sort_order: true,
  created_at: true,
  updated_at: true,
};

// Nama dalam {kurung} yang tidak dikenal ditolak waktu simpan (cegah typo seperti {nma}).
export function assertKnownPlaceholders(body) {
  const unknown = findUnknownPlaceholders(body);
  if (unknown.length > 0) throw new ResponseError(400, "CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER", { unknown });
}

// user_id disembunyikan dari response; `source` menggantikannya.
export const presentChatTemplate = ({ user_id, ...t }) => ({
  ...t,
  source: user_id === null ? "SYSTEM" : "OWN",
  is_editable: user_id !== null,
});
