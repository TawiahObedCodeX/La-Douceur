import { AdminTablePageSkeleton } from "@/components/loading/page-skeletons";

export default function Loading() {
  return <AdminTablePageSkeleton columns={7} rows={8} filters label="Loading orders" />;
}
