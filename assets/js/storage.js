/* Tiny localStorage-backed persistence for demo records. */

export const STORAGE_KEY = 'ol_history_v2';

export function loadRecords(){
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter(r => r && r.id && Array.isArray(r.steps)) : [];
  } catch (e) {
    return [];
  }
}

export function saveRecords(records){
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch (e) {}
}

export function clearRecords(){
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
}
