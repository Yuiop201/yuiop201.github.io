'use client'
import { nowISO, uid, clone, loadJSON, saveJSON } from './utils';

export const DEFAULT_DB = {
  config: {
    spendMultiplier: 1.25,           // ×1.25 ONLY on payouts (requests → READY)
    roles: ['Admin','Quartermaster','Officer','Citizen','Diplomat','Judge'],
    statuses: ['NEW','APPROVED','READY','PICKED','DENIED'],
    locations: ['Main Hub','North Depot','South Depot'],
    taxes: { depositPct: 3, sellPct: 5, buyPct: 0 }
  },
  items: [
    { item_id:'ITM-0001', name:'Cobblestone', category:'Blocks', stack_size:64, unit:'ea', points:1,  notes:'Base block' },
    { item_id:'ITM-0003', name:'Iron Ingot',  category:'Ores',   stack_size:64, unit:'ea', points:8,  notes:'' },
    { item_id:'ITM-0004', name:'Diamond',     category:'Ores',   stack_size:64, unit:'ea', points:64, notes:'' }
  ],
  stock: [
    { stock_id:'STK-0001', item_id:'ITM-0001', location:'Main Hub', chest_coords:'0,64,0', quantity:256, last_update:nowISO(), by_user:'System' }
  ],
  requests: [],
  players: [],
  transactions: [],
  treasury: { balance: 0 },
  orders: [],
  projects: [],
  laws: [],
  treaties: [],
  elections: [],
  votes: [],
  audit: []
};

export function useDBKey(){ return 'civ-qm-db-v1'; }
export function loadDB(){ return loadJSON(useDBKey(), DEFAULT_DB); }
export function saveDB(db){ return saveJSON(useDBKey(), db); }

export function creditPlayer(players, name, amount){
  const list = clone(players);
  const i = list.findIndex(p=>p.name===name);
  if (i>=0) list[i].balance = Number(list[i].balance||0) + Number(amount||0);
  else list.push({ player_id: uid('PLY'), name, balance: Number(amount||0) });
  return list;
}
export function debitPlayer(players, name, amount){
  const list = clone(players);
  const i = list.findIndex(p=>p.name===name);
  if (i>=0) list[i].balance = Number(list[i].balance||0) - Number(amount||0);
  return list;
}

// re-export helpers
export { uid, nowISO, clone } from './utils';

import { supabase } from '../supabase'
import { loadCloudState, saveCloudState } from './cloudState'

export const DB_KEY = 'civ-qm-db-v1'

// Cloud-priorisiertes Laden
export async function loadDBWithCloud(fallback = DEFAULT_DB){
  const local = loadJSON(DB_KEY, fallback)
  const { data: { session } } = await supabase.auth.getSession()
  const userId = session?.user?.id
  if(!userId) return local

  const cloud = await loadCloudState(userId)
  if(!cloud){                       // erster Start: lokalen Stand hochladen
    await saveCloudState(userId, local)
    return local
  }
  saveJSON(DB_KEY, cloud)           // lokalen Cache aktualisieren
  return cloud
}

// Speichern: immer lokal, plus (falls eingeloggt) in die Cloud
export async function saveDBWithCloud(db){
  saveJSON(DB_KEY, db)
  const { data: { session } } = await supabase.auth.getSession()
  const userId = session?.user?.id
  if(userId) await saveCloudState(userId, db)
}
