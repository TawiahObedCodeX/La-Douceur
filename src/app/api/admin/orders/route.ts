import { Prisma } from "@prisma/client";
import { fail, ok } from "@/lib/api";
import { adminContext } from "@/lib/admin-api";
import { db } from "@/lib/db";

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

    const where: Prisma.OrderWhereInput = {
      ...(status ? { orderStatus: status as Prisma.OrderWhereInput["orderStatus"] } : {}),
      ...(search
        ? {
            OR: [
              { orderNumber: { contains: search, mode: "insensitive" } },
              { customerEmail: { contains: search, mode: "insensitive" } },
              { customerPhone: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    };

    const [orders, total] = await Promise.all([
      db.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { items: true, user: { select: { firstName: true, lastName: true, email: true } } },
      }),
      db.order.count({ where }),
    ]);
    return ok({ orders, total, page, pageSize });
  } catch (error) {
    return fail(error);
  }
}
