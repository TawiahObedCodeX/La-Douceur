import { fail, ok } from "@/lib/api";
import { adminContext } from "@/lib/admin-api";
import { db } from "@/lib/db";

export async function GET() {
  try {
    await adminContext();
    const customers = await db.user.findMany({
      where: { role: "CUSTOMER" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    });
    return ok({ customers });
  } catch (error) {
    return fail(error);
  }
}
