// pages/api/points.js
export default async function handler(req, res) {
  try {
    const version = String(req.query.version || '1.20.4')
    const mcdataFactory = require('minecraft-data')
    const mcData = mcdataFactory(version)
    if (!mcData?.itemsArray) return res.status(400).json({ error: `unsupported_version:${version}` })

    const items = mcData.itemsArray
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
          points: assignPoints(name, stack),
          notes: ''
        }
      })

    res.status(200).json({ version, count: items.length, items })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'internal_error' })
  }
}

// gleiche helpers wie in seed-items
function isOverworld(n=''){ n=n.toLowerCase(); return ![
  'nether','netherrack','basalt','blackstone','gilded_blackstone','crimson','warped',
  'weeping_vines','twisting_vines','shroomlight','soul_sand','soul_soil','ancient_debris',
  'netherite','blaze','ghast','magma_cream','hoglin','strider','wither','piglin',
  'zombified_piglin','nether_brick','nether_wart','lodestone','quartz'
].some(p=>n.includes(p)) }
function assignPoints(name, stack=64){
  if (/(log|wood|planks|leaves|sapling|stick|bamboo)/.test(name)) return 0.5
  const base = stack===64?1:stack===16?4:stack===1?16:Math.max(1,Math.round(64/stack))
  if (/diamond/.test(name)) return Math.max(base,50)
  if (/emerald/.test(name)) return Math.max(base,40)
  if (/gold_ingot|raw_gold/.test(name)) return Math.max(base,15)
  if (/iron_ingot|raw_iron/.test(name)) return Math.max(base,10)
  if (/copper_ingot|raw_copper/.test(name)) return Math.max(base,5)
  if (/lapis_lazuli/.test(name)) return Math.max(base,8)
  if (/redstone/.test(name)) return Math.max(base,3)
  if (/coal/.test(name)) return Math.max(base,2)
  if (/amethyst/.test(name)) return Math.max(base,6)
  if (/(wheat|carrot|potato|beetroot|sugar|cocoa|kelp)/.test(name)) return Math.max(base,2)
  if (/(bread|cooked|stew|soup)/.test(name)) return Math.max(base,3)
  if (/(wooden_|leather_)/.test(name)) return Math.max(base,4)
  if (/(stone_|chainmail_)/.test(name)) return Math.max(base,6)
  if (/(iron_)/.test(name)) return Math.max(base,12)
  if (/(golden_)/.test(name)) return Math.max(base,10)
  if (/(diamond_)/.test(name)) return Math.max(base,40)
  if (/(dirt|sand|gravel|cobblestone|stone|andesite|diorite|granite|deepslate|clay)/.test(name)) return Math.max(base,1)
  return Math.max(1,base)
}
function inferCategory(name){
  if (/(log|wood|planks|leaves|sapling|bamboo)/.test(name)) return 'Wood'
  if (/(stone|cobblestone|deepslate|andesite|diorite|granite|clay|sand|gravel)/.test(name)) return 'Stone/Soil'
  if (/(ingot|raw_|nugget|ore|diamond|emerald|lapis|redstone|amethyst)/.test(name)) return 'Ores/Metals/Gems'
  if (/(sword|pickaxe|axe|shovel|hoe|helmet|chestplate|leggings|boots|shield)/.test(name)) return 'Gear'
  if (/(wheat|carrot|potato|beetroot|bread|cooked|stew|soup|fish|meat|apple)/.test(name)) return 'Food'
  return 'Misc'
}
