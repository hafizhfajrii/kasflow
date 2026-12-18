export default function PengaturanLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-44 rounded-lg bg-[var(--color-border)]/70" />
        <div className="h-4 w-56 rounded-lg bg-[var(--color-border)]/50" />
      </div>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3"
        >
          <div className="h-5 w-36 rounded-md bg-[var(--color-border)]/70" />
          <div className="h-10 w-full rounded-xl bg-[var(--color-border)]/40" />
        </div>
      ))}
    </div>
  );
}
