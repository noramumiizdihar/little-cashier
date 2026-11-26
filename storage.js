export const newProfile = (name, avatar) => ({
  name, avatar, levels:{easy:1,medium:1,hard:1}, free:1, stars:0, stickers:[], accessory:false, badge:false, decoration:false, bunting:false,
  stats:{completed:0,first:0,retried:0,attempts:0,denominations:{},seconds:0,days:{}}, limit:0
});
const fresh = () => ({
  active:0, settings:{language:'ms', music:0.22, sfx:0.65, voice:0.75},
  profiles:[newProfile('Maya','maya'),newProfile('Afiq','afiq'),newProfile('Mei','mei')]
});

function open() {
  return new Promise((resolve,reject)=>{
    const request = indexedDB.open('little-cashier',1);
    request.onupgradeneeded = () => request.result.createObjectStore('game');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Storage is blocked'));
  });
}
export async function loadStorage() {
  try {
    const database = await open();
    const result = await new Promise((resolve,reject)=>{
      const request = database.transaction('game').objectStore('game').get('profiles');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return {
      state:result ?? fresh(),
      save(state) {
        return new Promise((resolve,reject)=>{
          const transaction = database.transaction('game','readwrite');
          transaction.objectStore('game').put(state,'profiles');
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
        });
      }
    };
  } catch {
    try {
      const key = 'little-cashier-v1';
      const state = JSON.parse(localStorage.getItem(key)) ?? fresh();
      localStorage.setItem(key,JSON.stringify(state));
      return {state, save:async next => localStorage.setItem(key,JSON.stringify(next))};
    } catch {
      return {state:fresh(), temporary:true, save:async ()=>{}};
    }
  }
}
