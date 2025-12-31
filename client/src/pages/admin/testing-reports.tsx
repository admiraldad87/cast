export default function TestingReports() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-6 py-12">
      <div className="max-w-2xl w-full rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-8 shadow-2xl shadow-slate-900/40">
        <p className="text-sm uppercase tracking-[0.3em] text-amber-300 mb-4">Maintenance Notice</p>
        <h1 className="text-3xl font-semibold leading-snug mb-4">Command Shell Reporting in Effect</h1>
        <p className="text-lg text-slate-200">
          The visual dashboard is temporarily paused. For now the reporting workflow runs entirely via the
          COMMAND SHELL version of the tooling, which keeps generating the same data without this UI.
        </p>
        <p className="mt-6 text-sm text-slate-400">
          We will bring the in-browser experience back once the backend integration has stabilized. Thanks for your patience!
        </p>
      </div>
    </div>
  );
}
