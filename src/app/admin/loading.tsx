export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-56 animate-pulse rounded-md bg-neutral-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-xl bg-neutral-200"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl bg-neutral-200" />
    </div>
  );
}
