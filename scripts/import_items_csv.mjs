import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}
const sb = createClient(url, key, { auth: { persistSession: false } })

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/)
  const header = lines.shift().split(',').map(s => s.trim())
  return lines.map(line => {
    const cols = []
    let cur = '', inQ = false
    for (let ch of line) {
      if (ch === '"' ) { inQ = !inQ; continue }
      if (ch === ',' && !inQ) { cols.push(cur); cur=''; continue }
      cur += ch
    }
    cols.push(cur)
    const row = {}
    header.forEach((h,i)=> row[h] = (cols[i] ?? '').trim())
    return row
  })
}

async function main() {
  const csv = readFileSync('data/items_overworld.csv', 'utf8')
  const rows = parseCSV(csv).map(r => ({
    item_id: r.item_id,
    name: r.name,
    category: r.category || 'Misc',
    stack_size: Number(r.stack_size || 64),
    unit: 'ea',
    points: Number(r.points || 1),
    notes: r.notes || '',
    source_version: 'manual'
  }))

  // Upsert in Batches
  const BATCH = 500
  for (let i=0; i<rows.length; i+=BATCH) {
    const chunk = rows.slice(i, i+BATCH)
    const { error } = await sb.from('items_ref').upsert(chunk, { onConflict: 'item_id' })
    if (error) {
      console.error('Upsert error:', error)
      process.exit(1)
    }
  }
  console.log(`Imported ${rows.length} items ✓`)
}

main().catch(e=>{ console.error(e); process.exit(1) })
