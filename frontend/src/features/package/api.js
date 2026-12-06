import api from "../../lib/api/client.js";

export async function fetchPackages() {
  const res = await api.get("/packages");
  return res.data.data;
}
