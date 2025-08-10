// pages/index.jsx
import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_DB, loadDBWithCloud, saveDBWithCloud } from '../lib/db'
import { StatCard } from '../components/DashboardCards'
import { Card, TreasuryLine, StockBar, PlayersPie, RequestsBar } from '../components/Charts'

const DAY = 24*60*60*1000

export default function Dashboard() {
  const [db, setDB] = useState(null)
  const [range, setRange] = useState(30) // days for charts & activity

  // Load state (cloud preferred)
  useEffect(() => { (async()=>{
    const data = await loadDBWithCloud(DEFAULT_DB)
    setDB(data)
  })() }, [])

  // Persist
  useEffect(() => { if (db) saveDBWithCloud(db) }, [db])

  // ---------- Derived KPIs (hooks BEFORE render)
  const totalItems = useMemo(()=> db ? db.items.length : 0, [db])
  const totalStock = useMemo(()=> db ? db.stock.reduce((a,s)=>a+Number(s.quantity||0),0) : 0, [db])
  const openReqs   = useMemo(()=> db ? db.requests.filter(r=>['NEW','APPROVED'].includes(r.status)).length : 0, [db])
  const totalPts   = useMemo(()=> db ? db.players.reduce((a,p)=>a+Number(p.balance||0),0) : 0, [db])
  const treasury   = useMemo(()=> db ? Number(db.treasury.balance||0) : 0, [db])

  // Recent activity (within range)
  const recentTx = useMemo(()=>{
    if(!db) return []
    const cutoff = Date.now() - range*DAY
    return db.transactions
      .filter(t=> new Date(t.ts).getTime() >= cutoff)
      .sort((a,b)=> (b.ts||'').localeCompare(a.ts||''))
      .slice(0,10)
  }, [db, range])

  if (!db) return <section className="card">Loading…</section>

  return (
    <section className="space-y-6">
      {/* Header + Range */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Dashboard</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-400">Range</span>
          <div className="flex gap-1">
            {[7,30,90].map(d=>(
              <button key={d}
                onClick={()=>setRange(d)}
                className={`px-3 py-1 rounded-xl border ${range===d?'border-cyan-500 bg-cyan-500/10':'border-neutral-800 hover:bg-neutral-900'}`}>
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Items" value={totalItems}/>
        <StatCard label="Total Stock (qty)" value={totalStock}/>
        <StatCard label="Open Requests" value={openReqs}/>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Total Player Points" value={totalPts} hint={`Payout multiplier ×${db.config.spendMultiplier}`}/>
        <StatCard label="Treasury Balance" value={treasury}/>
        <div className="card">
          <div className="text-xs text-neutral-400 mb-1">Shortage Helper</div>
          <div className="text-sm text-neutral-300">Track stock, requests and player points at a glance.</div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card title={`Treasury – taxes over last ${range}d`}><TreasuryLine db={db}/></Card>
        <Card title="Top Stock (qty)"><StockBar db={db}/></Card>
        <Card title="Player points share"><PlayersPie db={db}/></Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Requests by status"><RequestsBar db={db}/></Card>
        <Card title="Recent activity">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead><tr><th>Time</th><th>Player</th><th>Type</th><th className="text-right">Amount</th><th>Reason</th></tr></thead>
              <tbody>
                {recentTx.length===0 && <tr><td colSpan={5} className="text-neutral-500">No activity in this range.</td></tr>}
                {recentTx.map((t,i)=>(
                  <tr key={i}>
                    <td className="whitespace-nowrap">{t.ts}</td>
                    <td>{t.player||'-'}</td>
                    <td>{t.type}</td>
                    <td className="text-right">{t.amount}</td>
                    <td className="truncate max-w-[260px]">{t.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </section>
  )
}
