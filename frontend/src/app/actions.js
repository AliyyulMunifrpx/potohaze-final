"use server";

import { revalidatePath } from "next/cache";

export async function refreshCompro(slug) {
  if (typeof slug !== "string" || !slug) return;
  revalidatePath(`/${slug}`);
}
