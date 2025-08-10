import { useEffect, useState } from 'react';
import { loadDB, saveDB, uid, nowISO, clone } from '../lib/db';

function TI({ label, value, onChange, type='text' }){
  return <label className="block"><div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type} onChange={e=>onChange(type==='number'?Number(e.target.value):e.target.value)}/></label>
}

export default function ElectionsPage(){
  const [db,setDB]=useState(loadDB());
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState({ election_id: uid('ELC'), title:'', status:'OPEN', candidates:'', closesAt:'' });
  useEffect(()=>{ saveDB(db); },[db]);

  function vote(el){
    const voter = prompt('Your player name?'); if(!voter) return;
    const choice = prompt('Vote for candidate (exact name):'); if(!choice) return;
    setDB(prev=>({ ...prev, votes: [...prev.votes, { vote_id: uid('VOTE'), election_id: el.election_id, voter, choice, ts: nowISO() }] }));
  }
  function tally(el){
    const votes = db.votes.filter(v=>v.election_id===el.election_id);
    const counts = {}; votes.forEach(v=>counts[v.choice]=(counts[v.choice]||0)+1);
    alert('Results:\n' + Object.entries(counts).map(([k,v])=>`${k}: ${v}`).join('\n'));
  }

  const onAdd=()=>{ setDraft({ election_id: uid('ELC'), title:'', status:'OPEN', candidates:'', closesAt:'' }); setOpen(true); }
  const onEdit=r=>{ setDraft(r); setOpen(true); }
  const onDelete=r=> setDB(prev=>({ ...prev, elections: prev.elections.filter(i=>i.election_id!==r.election_id) }));

  return (
    <section>
      <div className="flex items-center justify-between mb-3"><h2 className="text-xl font-semibold">Elections</h2><button className="btn" onClick={onAdd}>Add Election</button></div>
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead><tr><th>Title</th><th>Status</th><th>Closes</th><th/></tr></thead>
          <tbody>{db.elections.map((r,i)=>(
            <tr key={i}>
              <td>{r.title}</td><td>{r.status}</td><td>{r.closesAt}</td>
              <td className="text-right whitespace-nowrap">
                {r.status==='OPEN' && <button className="btn-ghost" onClick={()=>vote(r)}>Vote</button>}
                <button className="btn-ghost" onClick={()=>tally(r)}>Tally</button>
                <button className="btn-ghost" onClick={()=>onEdit(r)}>Edit</button>
                <button className="btn-ghost" onClick={()=>onDelete(r)}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-[95%] max-w-2xl card">
            <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-semibold">Edit Election</h3><button className="btn-ghost" onClick={()=>setOpen(false)}>✕</button></div>
            <div className="grid md:grid-cols-2 gap-3">
              <TI label="Election ID" value={draft.election_id} onChange={v=>setDraft({...draft,election_id:v})}/>
              <TI label="Title" value={draft.title} onChange={v=>setDraft({...draft,title:v})}/>
              <TI label="Status" value={draft.status} onChange={v=>setDraft({...draft,status:v})}/>
              <TI label="Candidates (comma-separated)" value={draft.candidates} onChange={v=>setDraft({...draft,candidates:v})}/>
              <TI label="Closes At (optional)" value={draft.closesAt} onChange={v=>setDraft({...draft,closesAt:v})}/>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={()=>setOpen(false)}>Cancel</button>
              <button className="btn" onClick={()=>{
                setDB(prev=>{ const list=clone(prev.elections); const i=list.findIndex(x=>x.election_id===draft.election_id); if(i>=0) list[i]=draft; else list.push(draft); return { ...prev, elections:list } });
                setOpen(false);
              }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
