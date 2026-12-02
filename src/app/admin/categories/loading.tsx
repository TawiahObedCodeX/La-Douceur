import { AdminTablePageSkeleton } from "@/components/loading/page-skeletons";

export default function Loading() {
  return <AdminTablePageSkeleton columns={5} rows={8} action label="Loading categories" />;
}
