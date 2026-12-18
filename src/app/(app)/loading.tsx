export default function AppPageLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-7 w-44 rounded-lg bg-[var(--color-border)]/70" />
          <div className="h-9 w-40 rounded-xl bg-[var(--color-border)]/50" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-[var(--color-border)]/40" />
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 w-full rounded-xl bg-[var(--color-border)]/40" />
        ))}
      </div>
    </div>
  );
}
