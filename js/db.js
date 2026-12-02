/* Küçük bir IndexedDB yardımcısı. Her şey telefonda saklanır. */
const DB = (() => {
  const NAME = 'yolnotlari', VER = 2;
  const STORES = ['trips', 'places', 'tickets', 'expenses', 'board', 'polaroids', 'blobs', 'meta'];
  let db;
  function open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        STORES.forEach((s) => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); });
      };
      r.onsuccess = () => { db = r.result; res(db); };
      r.onerror = () => rej(r.error);
    });
  }
  function tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      const out = fn(s);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      t.onerror = () => rej(t.error);
    });
  }
  return {
    STORES, open,
    all: (s) => tx(s, 'readonly', (st) => st.getAll()),
    get: (s, id) => tx(s, 'readonly', (st) => st.get(id)),
    put: (s, obj) => tx(s, 'readwrite', (st) => { st.put(obj); }),
    putMany: (s, arr) => tx(s, 'readwrite', (st) => { arr.forEach((o) => st.put(o)); }),
    del: (s, id) => tx(s, 'readwrite', (st) => { st.delete(id); }),
    clear: (s) => tx(s, 'readwrite', (st) => { st.clear(); }),
  };
})();
