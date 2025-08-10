import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_DB, loadDBWithCloud, saveDBWithCloud } from '../lib/db'

function TI({ label, value, onChange, type='text' }){
  return <label className="block">
    <div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type}
      onChange={e=>onChange(type==='number'?Number(e.target.value):e.target.value)}/>
  </label>
}

export default function SettingsPage(){
  const [db,setDB]=useState(null)

  useEffect(()=>{ (async ()=>{
    const data = await loadDBWithCloud(DEFAULT_DB)
    setDB(data)
  })() }, [])
  useEffect(()=>{ if(db) saveDBWithCloud(db) }, [db])

  // ✅ Hook vor return, mit Fallback:
  const json = useMemo(()=> db ? JSON.stringify(db,null,2) : '', [db])

  if(!db) return <section className="card">Loading…</section>

  function reset(){ if(confirm('Reset to defaults?')) setDB(DEFAULT_DB) }

  return (
    <section className="grid md:grid-cols-2 gap-4">
      <div className="card space-y-3">
        <h3 className="text-lg font-semibold">Economy</h3>
        <TI label="Payout Multiplier (x)" type="number" value={db.config.spendMultiplier}
            onChange={v=>setDB(prev=>({ ...prev, config:{...prev.config, spendMultiplier:Number(v)} }))}/>
        <div className="grid grid-cols-3 gap-3">
          <TI label="Tax: Deposit %" type="number" value={db.config.taxes.depositPct}
              onChange={v=>setDB(prev=>({ ...prev, config:{...prev.config, taxes:{...prev.config.taxes, depositPct:Number(v)}} }))}/>
          <TI label="Tax: Sell %" type="number" value={db.config.taxes.sellPct}
              onChange={v=>setDB(prev=>({ ...prev, config:{...prev.config, taxes:{...prev.config.taxes, sellPct:Number(v)}} }))}/>
          <TI label="Tax: Buy %" type="number" value={db.config.taxes.buyPct}
              onChange={v=>setDB(prev=>({ ...prev, config:{...prev.config, taxes:{...prev.config.taxes, buyPct:Number(v)}} }))}/>
        </div>
        <div className="card">
          <div className="text-xs text-neutral-400 mb-1">Treasury</div>
          <div className="text-2xl font-semibold">{db.treasury.balance}</div>
        </div>
        <div className="flex gap-2">
          <button className="btn" onClick={()=>navigator.clipboard.writeText(json)}>Copy JSON</button>
          <button className="btn-ghost" onClick={reset}>Reset</button>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-2">Import JSON</h3>
        <input type="file" accept="application/json" className="input" onChange={async (e)=>{
          const file = e.target.files?.[0]; if(!file) return
          const txt = await file.text(); const data = JSON.parse(txt)
          setDB(data)
        }}/>
      </div>
    </section>
  )
}
