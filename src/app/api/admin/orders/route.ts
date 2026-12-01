import { or } from "@prisma/orm-postgres/orm-client";
import { fail, ok } from "@/lib/api";
import { adminContext } from "@/lib/admin-api";
import { db } from "@/lib/db";
import type { OrderStatus } from "@/lib/types";

export async function GET(request: Request) {
  try {
    await adminContext();
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 20) || 20));
    const status = url.searchParams.get("status");
    const search = url.searchParams.get("search")?.trim();
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");

    let matching = db.orm.public.Order;
    if (status) matching = matching.where({ orderStatus: status as OrderStatus });
    if (search) {
      const term = `%${search}%`;
      matching = matching.where((order) =>
        or(
          order.orderNumber.ilike(term),
          order.customerEmail.ilike(term),
          order.customerPhone.ilike(term),
        ),
      );
    }
    if (from) matching = matching.where((order) => order.createdAt.gte(new Date(from)));
    if (to) matching = matching.where((order) => order.createdAt.lte(new Date(to)));

    const [orders, total] = await Promise.all([
      matching
        .orderBy((order) => order.createdAt.desc())
        .offset((page - 1) * pageSize)
        .limit(pageSize)
        .include("items")
        .include("user", (user) => user.select("firstName", "lastName", "email"))
        .all(),
      matching.aggregate((agg) => ({ total: agg.count() })).then((result) => result.total),
    ]);
    return ok({ orders, total, page, pageSize });
  } catch (error) {
    return fail(error);
  }
}
