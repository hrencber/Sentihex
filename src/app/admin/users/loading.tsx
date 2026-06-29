export default function AdminUsersLoading() {
  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="h-8 w-40 rounded-lg bg-slate-200 animate-pulse" />
          <div className="mt-2 h-4 w-32 rounded bg-slate-100 animate-pulse" />
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-32 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-10 w-24 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      </div>
      <div className="h-96 rounded-xl bg-slate-100 animate-pulse" />
    </div>
  );
}
