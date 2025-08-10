import { useEffect, useState } from 'react';
import { loadDB, saveDB, uid, clone } from '../lib/db';

function TI({ label, value, onChange, type='text' }){
  return <label className="block"><div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type} onChange={e=>onChange(type==='number'?Number(e.target.value):e.target.value)}/></label>
}

export default function LawsPage(){
  const [db,setDB]=useState(loadDB());
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState({ law_id: uid('LAW'), title:'', text:'', version:1 });
  useEffect(()=>{ saveDB(db); },[db]);

  const onAdd=()=>{ setDraft({ law_id: uid('LAW'), title:'', text:'', version:1 }); setOpen(true); }
  const onEdit=r=>{ setDraft(r); setOpen(true); }
  const onDelete=r=> setDB(prev=>({ ...prev, laws: prev.laws.filter(i=>i.law_id!==r.law_id) }));

  return (
    <section>
      <div className="flex items-center justify-between mb-3"><h2 className="text-xl font-semibold">Laws</h2><button className="btn" onClick={onAdd}>Add Law</button></div>
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead><tr><th>Title</th><th>Version</th><th>Text</th><th/></tr></thead>
          <tbody>{db.laws.map((r,i)=>(
            <tr key={i}>
              <td>{r.title}</td><td>{r.version}</td><td className="max-w-[620px] truncate">{r.text}</td>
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
          <div className="w-[95%] max-w-2xl card">
            <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-semibold">Edit Law</h3><button className="btn-ghost" onClick={()=>setOpen(false)}>✕</button></div>
            <div className="grid gap-3">
              <TI label="Law ID" value={draft.law_id} onChange={v=>setDraft({...draft,law_id:v})}/>
              <TI label="Title" value={draft.title} onChange={v=>setDraft({...draft,title:v})}/>
              <TI label="Version" type="number" value={draft.version} onChange={v=>setDraft({...draft,version:v})}/>
              <label className="block">
                <div className="text-xs text-neutral-400 mb-1">Text</div>
                <textarea className="textarea h-40" value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})}/>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={()=>setOpen(false)}>Cancel</button>
              <button className="btn" onClick={()=>{
                setDB(prev=>{ const list=clone(prev.laws); const i=list.findIndex(x=>x.law_id===draft.law_id); if(i>=0) list[i]=draft; else list.push(draft); return { ...prev, laws:list } });
                setOpen(false);
              }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
