import { Skeleton } from "../../components/ui/skeleton";
import { Stack } from "../parts";

export function SkeletonDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Session card loading placeholder">
        <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-background p-3.5">
          <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-3.5 w-56 max-w-full" />
          </div>
        </div>
      </Stack>

      <Stack label="Para grid loading placeholder">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((k) => (
            <Skeleton key={k} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      </Stack>
    </div>
  );
}
