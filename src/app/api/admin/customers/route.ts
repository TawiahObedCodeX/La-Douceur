import { fail, ok } from "@/lib/api";
import { adminContext } from "@/lib/admin-api";
import { db } from "@/lib/db";

export async function GET() {
  try {
    await adminContext();
    const customers = await db.orm.public.User.where({ role: "CUSTOMER" })
      .orderBy((user) => user.createdAt.desc())
      .select("id", "firstName", "lastName", "email", "phone", "isActive", "createdAt")
      .include("orders", (orders) => orders.count())
      .all();
    return ok({
      customers: customers.map(({ orders, ...customer }) => ({
        ...customer,
        _count: { orders },
      })),
    });
  } catch (error) {
    return fail(error);
  }
}
