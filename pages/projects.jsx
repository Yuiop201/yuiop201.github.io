import { useEffect, useState } from 'react';
import { loadDB, saveDB, uid, clone } from '../lib/db';

function TI({ label, value, onChange, type='text' }){
  return <label className="block"><div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type} onChange={e=>onChange(type==='number'?Number(e.target.value):e.target.value)}/></label>
}

export default function ProjectsPage(){
  const [db,setDB]=useState(loadDB());
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState({ project_id: uid('PRJ'), name:'', tag:'Infrastructure', notes:'' });
  useEffect(()=>{ saveDB(db); },[db]);

  const onAdd=()=>{ setDraft({ project_id: uid('PRJ'), name:'', tag:'Infrastructure', notes:'' }); setOpen(true); }
  const onEdit=r=>{ setDraft(r); setOpen(true); }
  const onDelete=r=> setDB(prev=>({ ...prev, projects: prev.projects.filter(i=>i.project_id!==r.project_id) }));

  return (
    <section>
      <div className="flex items-center justify-between mb-3"><h2 className="text-xl font-semibold">Projects</h2><button className="btn" onClick={onAdd}>Add Project</button></div>
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead><tr><th>Name</th><th>Tag</th><th>Notes</th><th/></tr></thead>
          <tbody>{db.projects.map((r,i)=>(
            <tr key={i}>
              <td>{r.name}</td><td>{r.tag}</td><td>{r.notes}</td>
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
            <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-semibold">Edit Project</h3><button className="btn-ghost" onClick={()=>setOpen(false)}>✕</button></div>
            <div className="grid md:grid-cols-2 gap-3">
              <TI label="Project ID" value={draft.project_id} onChange={v=>setDraft({...draft,project_id:v})}/>
              <TI label="Name" value={draft.name} onChange={v=>setDraft({...draft,name:v})}/>
              <TI label="Tag" value={draft.tag} onChange={v=>setDraft({...draft,tag:v})}/>
              <TI label="Notes" value={draft.notes} onChange={v=>setDraft({...draft,notes:v})}/>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={()=>setOpen(false)}>Cancel</button>
              <button className="btn" onClick={()=>{
                setDB(prev=>{ const list=clone(prev.projects); const i=list.findIndex(x=>x.project_id===draft.project_id); if(i>=0) list[i]=draft; else list.push(draft); return { ...prev, projects:list } });
                setOpen(false);
              }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
