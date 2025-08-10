'use client'
import { useMemo } from 'react'
import 'chart.js/auto'               // <— reicht, keine manuelle Registrierung nötig
import { Line, Bar, Pie } from 'react-chartjs-2'

export function Card({ title, children }) {
  return (
    <div className="card">
      <div className="mb-2 text-sm text-neutral-300 font-medium">{title}</div>
      {children}
    </div>
  )
}

export function TreasuryLine({ db }) {
  const data = useMemo(() => {
    let bal = 0
    const points = db.transactions
      .slice()
      .sort((a,b)=> (a.ts||'').localeCompare(b.ts||''))
      .map(t => {
        if (t.type === 'tax' || t.reason?.includes('tax')) bal += Number(t.amount||0)
        return { x: t.ts, y: bal }
      })
    return {
      labels: points.map(p=>p.x),
      datasets: [{ label: 'Treasury (tax only)', data: points.map(p=>p.y), fill: true, tension: .3 }]
    }
  }, [db])
  return <Line data={data} options={{ responsive:true, plugins:{legend:{display:false}}, scales:{x:{display:false}} }} />
}

export function StockBar({ db }) {
  const data = useMemo(()=>{
    const byItem = {}
    db.stock.forEach(s => { byItem[s.item_id] = (byItem[s.item_id]||0) + Number(s.quantity||0) })
    const labels = Object.keys(byItem).slice(0,12)
    return { labels, datasets: [{ label:'Qty', data: labels.map(k=>byItem[k]) }] }
  },[db])
  return <Bar data={data} options={{ responsive:true, plugins:{legend:{display:false}} }} />
}

export function PlayersPie({ db }) {
  const data = useMemo(()=>{
    const top = db.players.slice().sort((a,b)=>Number(b.balance)-Number(a.balance)).slice(0,8)
    return { labels: top.map(p=>p.name), datasets: [{ label:'Points', data: top.map(p=>Number(p.balance||0)) }] }
  },[db])
  return <Pie data={data} />
}

export function RequestsBar({ db }) {
  const statuses = ['NEW','APPROVED','READY','PICKED','DENIED']
  const counts = statuses.map(s => db.requests.filter(r=>r.status===s).length)
  return <Bar data={{ labels: statuses, datasets:[{ label:'Count', data: counts }] }} options={{ plugins:{legend:{display:false}} }} />
}
