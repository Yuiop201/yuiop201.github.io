import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_DB, loadDBWithCloud, saveDBWithCloud } from '../lib/db'

function TextInput({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <div className="text-xs text-neutral-400 mb-1">{label}</div>
      <input
        className="input"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
      />
    </label>
  )
}

export default function InventoryPage() {
  const [db, setDB] = useState(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [loc, setLoc] = useState('')

  useEffect(() => { (async () => {
    const data = await loadDBWithCloud(DEFAULT_DB)
    setDB(data)
  })() }, [])

  useEffect(() => { if (db) saveDBWithCloud(db) }, [db])

  // ---------- Aggregate: totals per item (and per location)
  const rows = useMemo(() => {
    if (!db) return []
    const itemMeta = {}
    db.items.forEach(i => { itemMeta[i.item_id] = i })

    // sum quantities per item + per location
    const sum = {}
    for (const s of db.stock) {
      const key = s.item_id
      if (!sum[key]) sum[key] = { totalQty: 0, byLoc: {} }
      const qty = Number(s.quantity || 0)
      sum[key].totalQty += qty
      const L = s.location || 'Unknown'
      sum[key].byLoc[L] = (sum[key].byLoc[L] || 0) + qty
    }

    // build rows with meta
    const out = Object.keys(sum).map(item_id => {
      const meta = itemMeta[item_id] || { name: '-', category: '-', points: 0 }
      const totalQty = sum[item_id].totalQty
      const pointsPer = Number(meta.points || 0)
      const totalPts = totalQty * pointsPer
      const byLocEntries = Object.entries(sum[item_id].byLoc)
        .sort((a,b)=>b[1]-a[1])
      const topLoc = byLocEntries.slice(0,3).map(([L,n])=>`${L} (${n})`).join(', ')
      return {
        item_id,
        name: meta.name,
        category: meta.category,
        pointsPer,
        totalQty,
        totalPts,
        byLocEntries,
        topLoc
      }
    })

    return out
  }, [db])

  // categories & locations for filters
  const categories = useMemo(() => {
    if (!db) return []
    const s = new Set(db.items.map(i => i.category).filter(Boolean))
    return Array.from(s).sort()
  }, [db])

  const locations = useMemo(() => {
    if (!db) return []
    const s = new Set(db.stock.map(s => s.location || 'Unknown'))
    // auch bekannte config-locations zuerst
    db.config?.locations?.forEach(L => s.add(L))
    return Array.from(s).sort()
  }, [db])

  // Filtering
  const filtered = useMemo(() => {
    return rows.filter(r => {
      if (q && !(r.item_id.toLowerCase().includes(q.toLowerCase()) || r.name.toLowerCase().includes(q.toLowerCase())))
        return false
      if (cat && r.category !== cat) return false
      if (loc) {
        // must have quantity at this location
        const found = r.byLocEntries?.some(([L, n]) => L === loc && n > 0)
        if (!found) return false
      }
      return true
    }).sort((a,b)=> b.totalQty - a.totalQty)
  }, [rows, q, cat, loc])

  // totals
  const grand = useMemo(() => {
    let qty = 0, pts = 0
    for (const r of filtered) { qty += r.totalQty; pts += r.totalPts }
    return { qty, pts }
  }, [filtered])

  if (!db) return <section className="card">Loading…</section>

  function exportCSV() {
    const header = ['Item ID','Name','Category','Points per','Total Qty','Total Points','Top Locations']
    const lines = [header.join(',')]
    for (const r of filtered) {
      const row = [
        r.item_id,
        `"${(r.name||'').replace(/"/g,'""')}"`,
        `"${(r.category||'').replace(/"/g,'""')}"`,
        r.pointsPer,
        r.totalQty,
        r.totalPts,
        `"${(r.topLoc||'').replace(/"/g,'""')}"`
      ]
      lines.push(row.join(','))
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `inventory_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Inventory (Totals)</h2>
        <div className="flex gap-2">
          <button className="btn" onClick={exportCSV}>Export CSV</button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid md:grid-cols-4 gap-3 mb-4">
        <TextInput label="Search" value={q} onChange={setQ} placeholder="Name or ID…" />
        <label className="block">
          <div className="text-xs text-neutral-400 mb-1">Category</div>
          <select className="select" value={cat} onChange={e=>setCat(e.target.value)}>
            <option value="">All</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block">
          <div className="text-xs text-neutral-400 mb-1">Location</div>
          <select className="select" value={loc} onChange={e=>setLoc(e.target.value)}>
            <option value="">All</option>
            {locations.map(L => <option key={L} value={L}>{L}</option>)}
          </select>
        </label>
        <div className="card flex items-center justify-between">
          <div className="text-sm text-neutral-300">Totals</div>
          <div className="text-sm text-neutral-400">
            Qty: <span className="font-semibold text-neutral-200">{grand.qty}</span> ·
            Points: <span className="font-semibold text-neutral-200">{grand.pts}</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Category</th>
              <th className="text-right">Points / item</th>
              <th className="text-right">Total qty</th>
              <th className="text-right">Total points</th>
              <th>Top locations</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="text-neutral-500">No items match your filters.</td></tr>
            )}
            {filtered.map((r,i)=>(
              <tr key={i}>
                <td className="whitespace-nowrap">{r.item_id}</td>
                <td>{r.name}</td>
                <td>{r.category}</td>
                <td className="text-right">{r.pointsPer}</td>
                <td className="text-right">{r.totalQty}</td>
                <td className="text-right">{r.totalPts}</td>
                <td className="truncate max-w-[280px]">{r.topLoc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-neutral-500">
        Totals are calculated from all stock rows. Item points come from the Items list.
      </p>
    </section>
  )
}
