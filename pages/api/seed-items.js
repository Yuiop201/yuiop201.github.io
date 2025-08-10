// pages/api/seed-items.js
import { createClient } from '@supabase/supabase-js'

// ---- env helper ----
function mustEnv(name) {
  const v = process.env[name]
  if (!v) throw new Error(`Missing env ${name}`)
  return v
}
function serviceSB() {
  const url = mustEnv('SUPABASE_URL')
  const key = mustEnv('SUPABASE_SERVICE_ROLE_KEY') // server only!
  return createClient(url, key, { auth: { persistSession: false } })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' })
  try {
    const version = String(req.query.version || '1.20.4')
    const mcdataFactory = require('minecraft-data')
    const mcData = mcdataFactory(version)
    if (!mcData?.itemsArray) return res.status(400).json({ error: `unsupported_version:${version}` })

    const rows = mcData.itemsArray
      .filter(i => isOverworld(i.name))
      .map(i => {
        const name = i.name?.toLowerCase() || ''
        const stack = Number(i.stackSize || 64)
        return {
          item_id: i.name,
          name: i.displayName || i.name,
          category: inferCategory(name),
          stack_size: stack,
          unit: 'ea',
          points: assignPoints(name, stack), // Holz etc. = 0.5
          notes: '',
          source_version: version
        }
      })

    const supabase = serviceSB()
    const BATCH = 500
    for (let k = 0; k < rows.length; k += BATCH) {
      const chunk = rows.slice(k, k + BATCH)
      const { error } = await supabase
        .from('items_ref')
        .upsert(chunk, { onConflict: 'item_id' })
      if (error) throw error
    }

    return res.status(200).json({ ok: true, version, count: rows.length })
  } catch (e) {
    console.error('[seed-items] error', e)
    return res.status(500).json({ error: 'internal_error', detail: String(e?.message || e) })
  }
}

/* -------- helpers (Filter/Heuristik) -------- */

// ohne Nether
function isOverworld(name = '') {
  name = name.toLowerCase()
  const bad = [
    'nether', 'netherrack', 'basalt', 'blackstone', 'gilded_blackstone',
    'crimson', 'warped', 'weeping_vines', 'twisting_vines', 'shroomlight',
    'soul_sand', 'soul_soil', 'ancient_debris', 'netherite',
    'blaze', 'ghast', 'magma_cream', 'hoglin', 'strider', 'wither',
    'piglin', 'zombified_piglin', 'nether_brick', 'nether_wart', 'lodestone',
    // Quartz ist nether-typisch – raus
    'quartz'
  ]
  return !bad.some(p => name.includes(p))
}

// Punkte: Holz/Planks/Leaves/Saplings = 0.5; Rest heuristisch
function assignPoints(name, stack = 64) {
  if (/(log|wood|planks|leaves|sapling|stick|bamboo)/.test(name)) return 0.5

  const base = baseByStack(stack)
  if (/diamond/.test(name)) return Math.max(base, 50)
  if (/emerald/.test(name)) return Math.max(base, 40)
  if (/gold_ingot|raw_gold/.test(name)) return Math.max(base, 15)
  if (/iron_ingot|raw_iron/.test(name)) return Math.max(base, 10)
  if (/copper_ingot|raw_copper/.test(name)) return Math.max(base, 5)
  if (/lapis_lazuli/.test(name)) return Math.max(base, 8)
  if (/redstone/.test(name)) return Math.max(base, 3)
  if (/coal/.test(name)) return Math.max(base, 2)
  if (/amethyst/.test(name)) return Math.max(base, 6)

  if (/(wheat|carrot|potato|beetroot|sugar|cocoa|kelp)/.test(name)) return Math.max(base, 2)
  if (/(bread|cooked|stew|soup)/.test(name)) return Math.max(base, 3)

  if (/(wooden_|leather_)/.test(name)) return Math.max(base, 4)
  if (/(stone_|chainmail_)/.test(name)) return Math.max(base, 6)
  if (/(iron_)/.test(name)) return Math.max(base, 12)
  if (/(golden_)/.test(name)) return Math.max(base, 10)
  if (/(diamond_)/.test(name)) return Math.max(base, 40)

  if (/(dirt|sand|gravel|cobblestone|stone|andesite|diorite|granite|deepslate|clay)/.test(name)) return Math.max(base, 1)

  return Math.max(1, base)
}
function baseByStack(stack) {
  if (stack === 64) return 1
  if (stack === 16) return 4
  if (stack === 1) return 16
  return Math.max(1, Math.round(64 / Number(stack || 64)))
}
function inferCategory(name) {
  if (/(log|wood|planks|leaves|sapling|bamboo)/.test(name)) return 'Wood'
  if (/(stone|cobblestone|deepslate|andesite|diorite|granite|clay|sand|gravel)/.test(name)) return 'Stone/Soil'
  if (/(ingot|raw_|nugget|ore|diamond|emerald|lapis|redstone|amethyst)/.test(name)) return 'Ores/Metals/Gems'
  if (/(sword|pickaxe|axe|shovel|hoe|helmet|chestplate|leggings|boots|shield)/.test(name)) return 'Gear'
  if (/(wheat|carrot|potato|beetroot|bread|cooked|stew|soup|fish|meat|apple)/.test(name)) return 'Food'
  return 'Misc'
}
