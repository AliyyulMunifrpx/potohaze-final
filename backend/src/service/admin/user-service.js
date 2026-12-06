import { supabase } from "../../application/supabase.js";
import { ResponseError } from "../../error/response-error.js";
import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import {
  getUsersValidation,
  updateUserStatusValidation,
} from "./../../validation/admin/user-validation.js";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  is_active: true,
  business_name: true,
  last_login_at: true,
  created_at: true,
};

async function listUsers(params) {
  const req = validate(getUsersValidation, params);

  const where = {
    role: "USER",
    ...(req.search && {
      OR: [
        { name: { contains: req.search, mode: "insensitive" } },
        { email: { contains: req.search, mode: "insensitive" } },
        { business_name: { contains: req.search, mode: "insensitive" } },
      ],
    }),
  };

  const [data, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { created_at: "desc" },
      skip: (req.page - 1) * req.limit,
      take: req.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data,
    paging: {
      page: req.page,
      limit: req.limit,
      total,
      total_pages: Math.ceil(total / req.limit),
    },
  };
}

async function updateUserStatus(params) {
  const req = validate(updateUserStatusValidation, params);

  const user = await prisma.user.findUnique({
    where: { id: req.id },
  });
  console.log(user);
  if (!user) throw new ResponseError(404, "USER_NOT_FOUND");
  if (user.role === "SUPER_ADMIN") {
    throw new ResponseError(400, "SUPER_ADMIN_CANNOT_BE_DEACTIVATED");
  }

  // ban di Supabase juga, biar refresh token ikut mati
  const { error } = await supabase.auth.admin.updateUserById(user.supabase_id, {
    ban_duration: req.is_active ? "none" : "876000h",
  });
  if (error) throw new ResponseError(400, error.message);

  return prisma.user.update({
    where: { id: user.id },
    data: { is_active: req.is_active },
    select: userSelect,
  });
}
export default {
  listUsers,
  updateUserStatus,
};
