'use strict';
// Save storage, validation, recovery and persistence. Gameplay supplies valid, upgrade, state and UI.
const MAX_SAVE=262144, observed=new Map(), blocked=new Set(), recovered=new Set();
function decode(raw){try{if(!raw||raw.length>MAX_SAVE)return null;let x=JSON.parse(raw);return valid(x)?x:null}catch{return null}}
function backupKey(k){return k+'-rolling-v1'}
function createSaveStorage(getStorage){return Object.freeze({getItem:key=>getStorage().getItem(key),setItem:(key,value)=>getStorage().setItem(key,value)});}
const saveStorage=createSaveStorage(()=>localStorage);
function backups(k){try{let a=JSON.parse(saveStorage.getItem(backupKey(k))||'[]');return Array.isArray(a)?a.filter(v=>typeof v==='string'&&decode(v)).slice(0,3):[]}catch{return []}}
function remember(k,raw){if(!decode(raw))return;let a=[raw,...backups(k).filter(v=>v!==raw)].slice(0,3);saveStorage.setItem(backupKey(k),JSON.stringify(a))}
// Prefer the primary save, then rolling backups, then the explicit checkpoint.
// Never replace unreadable data unless recovery can preserve the original.
function readSave(k){
  try{
    let raw=saveStorage.getItem(k);observed.set(k,raw);
    const usable=v=>{try{let x=decode(v);return x?upgrade(x):null}catch{return null}};
    let x=usable(raw);if(x)return x;
    for(let v of [...backups(k),saveStorage.getItem(k+'-checkpoint')]){
      let y=usable(v);if(!y)continue;
      if(raw!==null)saveStorage.setItem(k+'-damaged',raw);
      recovered.add(k);return y;
    }
    if(raw!==null)blocked.add(k);
  }catch{blocked.add(k)}return null;
}
function checkpoint(){let k=devMode?TEST_KEY:KEY;try{let raw=saveStorage.getItem(k);if(blocked.has(k)||raw!==observed.get(k))return false;let v=JSON.stringify(s);if(!decode(v))return false;remember(k,v);saveStorage.setItem(k+'-checkpoint',v);return true}catch{return false}}
function save(){let k=devMode?TEST_KEY:KEY;try{if(blocked.has(k)){saveNotice('Saving paused: existing save could not be read. Restore a valid backup.');return false}let raw=saveStorage.getItem(k);if(raw!==observed.get(k)){saveNotice('Saving paused: another window changed this save. Export if needed, then reopen.');return false}let next=JSON.stringify(s);if(!decode(next))throw Error('Invalid save');if(raw!==next){if(decode(raw))remember(k,raw);else if(recovered.has(k))remember(k,next);saveStorage.setItem(k,next);observed.set(k,next)}if(recovered.has(k)){saveNotice('Recovered from an automatic backup. Last saved: '+new Date().toLocaleTimeString());recovered.delete(k)}else{$('notice').textContent=devMode?'Developer test save saved.':'Saved on this device.';$('saveStatus').textContent='Last saved: '+new Date().toLocaleTimeString()}return true}catch{saveNotice('Automatic save failed — download a backup.');return false}}
