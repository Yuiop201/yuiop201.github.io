import { useEffect, useState } from 'react';
import { loadDB, saveDB, uid, clone } from '../lib/db';

function TI({ label, value, onChange, type='text' }){
  return <label className="block"><div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type} onChange={e=>onChange(type==='number'?Number(e.target.value):e.target.value)}/></label>
}

export default function DiplomacyPage(){
  const [db,setDB]=useState(loadDB());
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState({ treaty_id: uid('TRT'), name:'', with:'', status:'DRAFT', notes:'' });
  useEffect(()=>{ saveDB(db); },[db]);

  const onAdd=()=>{ setDraft({ treaty_id: uid('TRT'), name:'', with:'', status:'DRAFT', notes:'' }); setOpen(true); }
  const onEdit=r=>{ setDraft(r); setOpen(true); }
  const onDelete=r=> setDB(prev=>({ ...prev, treaties: prev.treaties.filter(i=>i.treaty_id!==r.treaty_id) }));

  return (
    <section>
      <div className="flex items-center justify-between mb-3"><h2 className="text-xl font-semibold">Diplomacy</h2><button className="btn" onClick={onAdd}>Add Treaty</button></div>
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead><tr><th>Treaty</th><th>With</th><th>Status</th><th>Notes</th><th/></tr></thead>
          <tbody>{db.treaties.map((r,i)=>(
            <tr key={i}>
              <td>{r.name}</td><td>{r.with}</td><td>{r.status}</td><td>{r.notes}</td>
              <td className="text-right whitespace-nowrap">
                <button className="btn-ghost" onClick={()=>onEdit(r)}>Edit</button>
                <button className="btn-ghost" onClick={()=>onDelete(r)}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-[95%] max-w-xl card">
            <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-semibold">Edit Treaty</h3><button className="btn-ghost" onClick={()=>setOpen(false)}>✕</button></div>
            <div className="grid md:grid-cols-2 gap-3">
              <TI label="Treaty ID" value={draft.treaty_id} onChange={v=>setDraft({...draft,treaty_id:v})}/>
              <TI label="Name" value={draft.name} onChange={v=>setDraft({...draft,name:v})}/>
              <TI label="With (faction)" value={draft.with} onChange={v=>setDraft({...draft,with:v})}/>
              <TI label="Status" value={draft.status} onChange={v=>setDraft({...draft,status:v})}/>
              <TI label="Notes" value={draft.notes} onChange={v=>setDraft({...draft,notes:v})}/>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={()=>setOpen(false)}>Cancel</button>
              <button className="btn" onClick={()=>{
                setDB(prev=>{ const list=clone(prev.treaties); const i=list.findIndex(x=>x.treaty_id===draft.treaty_id); if(i>=0) list[i]=draft; else list.push(draft); return { ...prev, treaties:list } });
                setOpen(false);
              }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
