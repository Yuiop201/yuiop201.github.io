'use client'
import { Check, Plus, Trash2, Pencil, X } from 'lucide-react'

export function AddBtn({onClick, children}){
  return <button className="btn" onClick={onClick}><Plus size={16}/>{children}</button>
}
export function GhostBtn({onClick, children}){
  return <button className="btn-ghost" onClick={onClick}>{children}</button>
}

export function Table({ columns, rows, onEdit, onDelete }){
  return (
    <div className="overflow-x-auto">
      <table className="table w-full">
        <thead><tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}<th/></tr></thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr key={idx}>
              {columns.map(c => <td key={c.key}>{c.render ? c.render(r[c.key], r) : String(r[c.key] ?? '')}</td>)}
              <td className="text-right whitespace-nowrap">
                {onEdit && <button className="btn-ghost" onClick={()=>onEdit(r)}><Pencil size={16}/></button>}
                {onDelete && <button className="btn-ghost" onClick={()=>onDelete(r)}><Trash2 size={16}/></button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Modal({ open, onClose, title, footer, children }){
  if(!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-[95%] max-w-2xl card shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button className="btn-ghost" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="space-y-3">{children}</div>
        <div className="mt-6 flex justify-end gap-2">{footer}</div>
      </div>
    </div>
  )
}

export function TextInput({ label, value, onChange, type='text', placeholder='' }){
  return (
    <label className="block">
      <div className="text-xs text-neutral-400 mb-1">{label}</div>
      <input className="input" value={value ?? ''} type={type} placeholder={placeholder}
             onChange={e=>onChange(type==='number'? Number(e.target.value) : e.target.value)}/>
    </label>
  )
}
export function Select({ label, value, onChange, options }){
  return (
    <label className="block">
      <div className="text-xs text-neutral-400 mb-1">{label}</div>
      <select className="select" value={value ?? ''} onChange={e=>onChange(e.target.value)}>
        <option value="" disabled>—</option>
        {options.map((o,i)=>(<option key={i} value={typeof o==='string'?o:o.value}>{typeof o==='string'?o:o.label}</option>))}
      </select>
    </label>
  )
}

export function Stat({ label, value, hint }){
  return (
    <div className="card">
      <div className="text-xs text-neutral-400">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
      {hint && <div className="text-xs text-neutral-500 mt-1">{hint}</div>}
    </div>
  )
}
