export function StatCard({ label, value, hint }){
  return (
    <div className="card">
      <div className="text-xs text-neutral-400">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
      {hint && <div className="text-xs text-neutral-500 mt-1">{hint}</div>}
    </div>
  );
}
