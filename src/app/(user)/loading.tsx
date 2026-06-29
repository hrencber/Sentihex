export default function UserLoading() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <div className="mb-8">
        <div className="h-8 w-56 rounded-lg bg-slate-200 animate-pulse" />
        <div className="mt-2 h-4 w-72 rounded bg-slate-100 animate-pulse" />
      </div>
      <div className="space-y-4">
        <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
        <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
      </div>
    </main>
  );
}
