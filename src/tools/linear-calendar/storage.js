// Keeps imported files in the browser (IndexedDB), so nothing leaves the
// machine and there's no need to import on every visit.

const DATABASE = 'linear-calendar';
const STORE = 'imports';

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact(mode, work) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

// Records are { id, fileName, text }. Saving an existing id replaces it.
export const loadImports = () => transact('readonly', (store) => store.getAll());

export const saveImports = (records) =>
  transact('readwrite', (store) => {
    for (const record of records) store.put(record);
  });

export const clearImports = () =>
  transact('readwrite', (store) => store.clear());
