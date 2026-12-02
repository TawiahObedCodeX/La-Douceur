import { AdminTablePageSkeleton } from "@/components/loading/page-skeletons";

export default function Loading() {
  return <AdminTablePageSkeleton columns={6} rows={8} label="Loading customers" />;
}
