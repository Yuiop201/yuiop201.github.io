'use client'
import { supabase } from '../supabase'

const STATE_ID = 'global' // optional pro Event/Faction ändern

export async function loadCloudState(userId){
  if(!userId) return null
  const { data, error } = await supabase
    .from('app_state').select('data').eq('id', STATE_ID).single()
  if (error && error.code !== 'PGRST116') console.error('[loadCloudState]', error)
  return data?.data ?? null
}

export async function saveCloudState(userId, data){
  if(!userId) return
  const row = { id: STATE_ID, owner: userId, data }
  const { error } = await supabase.from('app_state').upsert(row, { onConflict: 'id' })
  if (error) console.error('[saveCloudState]', error)
}
