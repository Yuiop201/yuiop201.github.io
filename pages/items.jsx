// pages/items.jsx
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'

export default function ItemsPage() {
  // Daten
  const [players, setPlayers] = useState([])
  const [items, setItems] = useState([])

  // Auswahl / Eingaben
  const [playerId, setPlayerId] = useState('')
  const [playerSearch, setPlayerSearch] = useState('')
  const [itemId, setItemId] = useState('')
  const [itemSearch, setItemSearch] = useState('')
  const [stacks, setStacks] = useState(0)
  const [extra, setExtra] = useState(0)

  // UI
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [msg, setMsg] = useState(null)

  // Loader-Funktionen
  async function loadPlayers() {
    try {
      const { data, error } = await supabase
        .from('players')
        .select('id, name, points')
        .order('name', { ascending: true })
      if (error) throw error
      setPlayers(data || [])
    } catch (e) {
      console.error('players load failed', e)
      setErr(prev => prev ?? (e.message || 'Players load failed'))

    }
  }

  async function loadItems() {
    try {
      const { data, error } = await supabase
        .from('items_ref')
        .select('item_id, name, stack_size, points')
        .order('name', { ascending: true })
      if (error) throw error
      setItems(data || [])
    } catch (e) {
      console.error('items_ref load failed', e)
      setErr(prev => prev ?? e.message || 'Items load failed')
    }
  }

  // Initial & Live-Refresh
  useEffect(() => {
    let mounted = true
    setLoading(true)

    Promise.all([loadPlayers(), loadItems()])
      .finally(() => mounted && setLoading(false))

    // Refresh bei Fenster-Fokus
    const onFocus = () => { loadPlayers(); loadItems() }
    window.addEventListener('focus', onFocus)

    // Realtime für Players
    const ch = supabase
      .channel('players-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, () => {
        loadPlayers()
      })
      .subscribe()

    return () => {
      mounted = false
      window.removeEventListener('focus', onFocus)
      supabase.removeChannel(ch)
    }
  }, [])

  // Gefilterte Player/Items
  const filteredPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase()
    if (!q) return players
    return players.filter(p =>
      p.name.toLowerCase().includes(q) ||
      String(p.id).toLowerCase().includes(q)
    )
  }, [players, playerSearch])

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase()
    if (!q) return items
    return items.filter(i =>
      i.name.toLowerCase().includes(q) ||
      i.item_id.toLowerCase().includes(q)
    )
  }, [items, itemSearch])

  // Ausgewähltes Item
  const itemRow = useMemo(
    () => items.find(i => i.item_id === itemId) || null,
    [items, itemId]
  )

  // Menge & Punkte
  const quantity = useMemo(() => {
    const stack = itemRow?.stack_size ?? 64
    const s = Number(stacks || 0)
    const e = Number(extra || 0)
    return s * stack + e
  }, [stacks, extra, itemRow])

  const basePoints = useMemo(() => {
    const p = Number(itemRow?.points || 0)
    return p * quantity
  }, [itemRow, quantity])

  const withdrawCost = useMemo(() => {
    return basePoints * 1.25
  }, [basePoints])

  // Toast-Helpers
  function toastOK(t) { setMsg(t); setTimeout(() => setMsg(null), 3000) }
  function toastERR(t) { setErr(t); setTimeout(() => setErr(null), 4000) }

  function ensureValid() {
    if (!playerId) { toastERR('Bitte zuerst einen Spieler wählen.'); return false }
    if (!itemId) { toastERR('Bitte zuerst ein Item wählen.'); return false }
    if (!quantity || quantity <= 0) { toastERR('Menge muss > 0 sein.'); return false }
    return true
  }

  // Deposit
  async function handleDeposit() {
    if (!ensureValid()) return
    try {
      setBusy(true); setErr(null)

      // Punkte addieren
      const { error: upErr } = await supabase.rpc('add_player_points', {
        p_player_id: playerId,
        p_delta: basePoints
      })
      if (upErr) throw upErr

      // Stock erhöhen
      const { error: stErr } = await supabase
        .from('stock')
        .upsert({ item_id: itemId, qty: quantity }, { onConflict: 'item_id', ignoreDuplicates: false })
      if (stErr) throw stErr

      // Transaktion loggen
      const { error: trErr } = await supabase.from('transactions').insert([{
        type: 'deposit',
        player_id: playerId,
        item_id: itemId,
        qty: quantity,
        points: basePoints
      }])
      if (trErr) throw trErr

      toastOK(`Deposit OK: +${quantity} • +${basePoints.toFixed(2)} pts`)
      setStacks(0); setExtra(0)
    } catch (e) {
      console.error(e)
      toastERR(e.message || 'Deposit fehlgeschlagen')
    } finally {
      setBusy(false)
    }
  }

  // Withdraw
  async function handleWithdraw() {
    if (!ensureValid()) return
    try {
      setBusy(true); setErr(null)

      const { data: sData, error: sErr } = await supabase
        .from('stock')
        .select('qty')
        .eq('item_id', itemId)
        .maybeSingle()
      if (sErr) throw sErr
      const current = Number(sData?.qty || 0)
      if (current < quantity) {
        toastERR(`Nicht genug Bestand. Verfügbar: ${current}, benötigt: ${quantity}`)
        setBusy(false)
        return
      }

      const { error: upErr } = await supabase.rpc('add_player_points', {
        p_player_id: playerId,
        p_delta: -withdrawCost
      })
      if (upErr) throw upErr

      const { error: stErr } = await supabase
        .from('stock')
        .update({ qty: current - quantity })
        .eq('item_id', itemId)
      if (stErr) throw stErr

      const { error: trErr } = await supabase.from('transactions').insert([{
        type: 'withdraw',
        player_id: playerId,
        item_id: itemId,
        qty: -quantity,
        points: -withdrawCost
      }])
      if (trErr) throw trErr

      toastOK(`Withdraw OK: -${quantity} • -${withdrawCost.toFixed(2)} pts`)
      setStacks(0); setExtra(0)
    } catch (e) {
      console.error(e)
      toastERR(e.message || 'Withdraw fehlgeschlagen')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Item Transactions</h1>

      {loading && <div className="text-sm text-neutral-400">Loading…</div>}
      {err && <div className="text-sm text-red-400">{err}</div>}
      {msg && <div className="text-sm text-emerald-400">{msg}</div>}

      {/* Controls */}
      <div className="grid md:grid-cols-4 gap-3">
        {/* Player Search + Select */}
        <div>
          <label className="block text-sm text-neutral-400 mb-1">Player</label>
          <input
            type="text"
            placeholder="Search player…"
            value={playerSearch}
            onChange={e => setPlayerSearch(e.target.value)}
            className="w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2 mb-2"
          />
          <select
            value={playerId}
            onChange={e => setPlayerId(e.target.value)}
            className="w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2"
          >
            <option value="">Select player...</option>
            {filteredPlayers.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Item Search + Select */}
        <div>
          <label className="block text-sm text-neutral-400 mb-1">Item</label>
          <input
            type="text"
            placeholder="Search item…"
            value={itemSearch}
            onChange={e => setItemSearch(e.target.value)}
            className="w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2 mb-2"
          />
          <select
            value={itemId}
            onChange={e => setItemId(e.target.value)}
            className="w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2"
          >
            <option value="">Select item...</option>
            {filteredItems.map(i => (
              <option key={i.item_id} value={i.item_id}>{i.name}</option>
            ))}
          </select>
        </div>

        {/* Stacks */}
        <div>
          <label className="block text-sm text-neutral-400 mb-1">Stacks</label>
          <input
            type="number"
            min="0"
            value={stacks}
            onChange={e => setStacks(e.target.value)}
            className="w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2"
          />
        </div>

        {/* Extra */}
        <div>
          <label className="block text-sm text-neutral-400 mb-1">Extra</label>
          <input
            type="number"
            min="0"
            value={extra}
            onChange={e => setExtra(e.target.value)}
            className="w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2"
          />
        </div>
      </div>

      {/* Live-Info */}
      <div className="text-sm text-neutral-400">
        Quantity: <b>{quantity}</b> | Points: <b>{basePoints.toFixed(2)}</b> | Withdraw cost: <b>{withdrawCost.toFixed(2)}</b>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleDeposit}
          disabled={busy}
          className="btn bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-md disabled:opacity-60"
        >
          Deposit
        </button>
        <button
          onClick={handleWithdraw}
          disabled={busy}
          className="btn bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-md disabled:opacity-60"
        >
          Withdraw (x1.25)
        </button>
      </div>
    </div>
  )
}
