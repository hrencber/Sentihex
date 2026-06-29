export default function AdminReportsLoading() {
  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="h-8 w-40 rounded-lg bg-slate-200 animate-pulse" />
          <div className="mt-2 h-4 w-56 rounded bg-slate-100 animate-pulse" />
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-36 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-10 w-28 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
        <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
      </div>
      <div className="h-96 rounded-xl bg-slate-100 animate-pulse" />
    </div>
  );
}
