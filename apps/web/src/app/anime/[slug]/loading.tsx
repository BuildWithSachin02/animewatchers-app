export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 h-4 w-40 animate-pulse rounded bg-surface-2" />
      <div className="grid gap-8 md:grid-cols-[280px_1fr]">
        <div className="mx-auto aspect-[2/3] w-full max-w-[280px] animate-pulse rounded-xl bg-surface-2 md:mx-0" />
        <div className="space-y-4">
          <div className="h-10 w-3/4 animate-pulse rounded-lg bg-surface-2" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
          <div className="flex gap-2">
            <div className="h-6 w-16 animate-pulse rounded-md bg-surface-2" />
            <div className="h-6 w-16 animate-pulse rounded-md bg-surface-2" />
            <div className="h-6 w-16 animate-pulse rounded-md bg-surface-2" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-3 w-full animate-pulse rounded bg-surface-2" />
            <div className="h-3 w-full animate-pulse rounded bg-surface-2" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-surface-2" />
          </div>
        </div>
      </div>
    </div>
  );
}
