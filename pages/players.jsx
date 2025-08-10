import { useEffect, useState } from 'react'
import { DEFAULT_DB, loadDBWithCloud, saveDBWithCloud, uid, clone } from '../lib/db'

function TI({ label, value, onChange, type='text' }){
  return <label className="block"><div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type}
      onChange={e=>onChange(type==='number'?Number(e.target.value):e.target.value)}/></label>
}

export default function PlayersPage(){
  const [db,setDB]=useState(null)
  const [open,setOpen]=useState(false)
  const [draft,setDraft]=useState({})

  useEffect(()=>{ (async ()=>{
    const data = await loadDBWithCloud(DEFAULT_DB)
    setDB(data)
  })() }, [])
  useEffect(()=>{ if(db) saveDBWithCloud(db) }, [db])

  if(!db) return null

  const onAdd=()=>{ setDraft({ player_id: uid('PLY'), name:'', balance:0 }); setOpen(true) }
  const onEdit=r=>{ setDraft(r); setOpen(true) }
  const onDelete=r=> setDB(prev=>({ ...prev, players: prev.players.filter(i=>i.player_id!==r.player_id) }))

  return (
    <section>
      <div className="flex items-center justify-between mb-3"><h2 className="text-xl font-semibold">Players</h2><button className="btn" onClick={onAdd}>Add Player</button></div>
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead><tr><th>Name</th><th>Points</th><th>Recent</th><th/></tr></thead>
          <tbody>
            {db.players.map((r,i)=>(
              <tr key={i}>
                <td>{r.name}</td>
                <td>{r.balance}</td>
                <td>{db.transactions.filter(t=>t.player===r.name).slice(-3).reverse().map(t=>`${t.type==='credit'?'+':'-'}${t.amount}`).join('  ')}</td>
                <td className="text-right whitespace-nowrap">
                  <button className="btn-ghost" onClick={()=>onEdit(r)}>Edit</button>
                  <button className="btn-ghost" onClick={()=>onDelete(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-[95%] max-w-xl card">
            <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-semibold">Edit Player</h3><button className="btn-ghost" onClick={()=>setOpen(false)}>✕</button></div>
            <div className="grid md:grid-cols-2 gap-3">
              <TI label="Player ID" value={draft.player_id} onChange={v=>setDraft({...draft,player_id:v})}/>
              <TI label="Name" value={draft.name} onChange={v=>setDraft({...draft,name:v})}/>
              <TI label="Balance" type="number" value={draft.balance} onChange={v=>setDraft({...draft,balance:v})}/>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={()=>setOpen(false)}>Cancel</button>
              <button className="btn" onClick={()=>{
                setDB(prev=>{
                  const list=clone(prev.players)
                  const i=list.findIndex(x=>x.player_id===draft.player_id)
                  if(i>=0) list[i]=draft; else list.push(draft)
                  return { ...prev, players:list }
                })
                setOpen(false)
              }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
