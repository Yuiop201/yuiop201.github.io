import { useEffect, useState } from 'react'
import { DEFAULT_DB, loadDBWithCloud, saveDBWithCloud, uid, clone, debitPlayer, creditPlayer } from '../lib/db'

function TI({ label, value, onChange, type='text' }){
  return <label className="block"><div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type}
      onChange={e=>onChange(type==='number'?Number(e.target.value):e.target.value)}/></label>
}

export default function MarketPage(){
  const [db,setDB]=useState(null)
  const [open,setOpen]=useState(false)
  const [draft,setDraft]=useState({ order_id: uid('ORD'), type:'sell', item_id:'', qty:0, price:0, owner:'', status:'OPEN' })

  useEffect(()=>{ (async ()=>{
    const data = await loadDBWithCloud(DEFAULT_DB)
    setDB(data)
  })() }, [])
  useEffect(()=>{ if(db) saveDBWithCloud(db) }, [db])

  if(!db) return null

  function add(){ setDraft({ order_id: uid('ORD'), type:'sell', item_id:'', qty:0, price:0, owner:'', status:'OPEN' }); setOpen(true) }
  function onEdit(r){ setDraft(r); setOpen(true) }
  function onDelete(r){ setDB(prev=>({ ...prev, orders: prev.orders.filter(i=>i.order_id!==r.order_id) })) }

  function buy(order){
    const buyer = prompt('Buyer name?'); if(!buyer) return;
    setDB(prev=>{
      const orders = clone(prev.orders)
      const i = orders.findIndex(o=>o.order_id===order.order_id)
      const o = orders[i]
      const total = Number(o.price||0) * Number(o.qty||0)
      const sellTax = Math.round(total * (prev.config.taxes.sellPct/100))
      const buyTax  = Math.round(total * (prev.config.taxes.buyPct/100))
      const pay = total + buyTax
      const buyerRow = prev.players.find(p=>p.name===buyer)
      if(!buyerRow || Number(buyerRow.balance)<pay){ alert('Insufficient buyer points'); return prev }
      const playersAfterDebit = debitPlayer(prev.players, buyer, pay)
      const sellerCredited = creditPlayer(playersAfterDebit, o.owner, total - sellTax)
      orders[i].status='FILLED'
      return { ...prev, orders, players: sellerCredited, treasury:{ balance: prev.treasury.balance + buyTax + sellTax } }
    })
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-3"><h2 className="text-xl font-semibold">Market</h2><button className="btn" onClick={add}>Add Order</button></div>
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead><tr><th>Type</th><th>Item</th><th>Qty</th><th>Price</th><th>Owner</th><th>Status</th><th/></tr></thead>
          <tbody>
            {db.orders.map((r,i)=>(
              <tr key={i}>
                <td>{r.type}</td><td>{r.item_id}</td><td>{r.qty}</td><td>{r.price}</td><td>{r.owner}</td><td>{r.status}</td>
                <td className="text-right whitespace-nowrap">
                  {r.status==='OPEN' && <button className="btn-ghost" onClick={()=>buy(r)}>Buy</button>}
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
          <div className="w-[95%] max-w-2xl card">
            <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-semibold">Edit Order</h3><button className="btn-ghost" onClick={()=>setOpen(false)}>✕</button></div>
            <div className="grid md:grid-cols-2 gap-3">
              <TI label="Type (sell/buy)" value={draft.type} onChange={v=>setDraft({...draft,type:v})}/>
              <TI label="Item ID" value={draft.item_id} onChange={v=>setDraft({...draft,item_id:v})}/>
              <TI label="Qty" type="number" value={draft.qty} onChange={v=>setDraft({...draft,qty:v})}/>
              <TI label="Price (pts)" type="number" value={draft.price} onChange={v=>setDraft({...draft,price:v})}/>
              <TI label="Owner (player)" value={draft.owner} onChange={v=>setDraft({...draft,owner:v})}/>
              <TI label="Status" value={draft.status} onChange={v=>setDraft({...draft,status:v})}/>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={()=>setOpen(false)}>Cancel</button>
              <button className="btn" onClick={()=>{
                setDB(prev=>{
                  const list=clone(prev.orders)
                  const i=list.findIndex(x=>x.order_id===draft.order_id)
                  if(i>=0) list[i]=draft; else list.push(draft)
                  return { ...prev, orders:list }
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
