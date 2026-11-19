export default function AdminQuizLoading() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="h-8 w-48 rounded-lg bg-slate-200 animate-pulse" />
        <div className="mt-2 h-4 w-64 rounded bg-slate-100 animate-pulse" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
