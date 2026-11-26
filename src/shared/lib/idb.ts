import { promisifyRequest, type UseStore } from "idb-keyval"

// Satu database IndexedDB `fleet-driver` dengan beberapa object store.
// `createStore()` bawaan idb-keyval hanya membuat store saat DB pertama kali
// dibuat, sehingga `createStore('fleet-driver', 'drafts')` +
// `createStore('fleet-driver', 'upload-queue')` akan gagal untuk store kedua.
// Di sini semua store dibuat sekaligus; hasilnya `UseStore` yang dipakai
// fungsi idb-keyval (`get`, `set`, `del`, `entries`, …).
//
// Menambah store baru = naikkan DB_VERSION.

const DB_NAME = "fleet-driver"
const DB_VERSION = 1
const STORE_NAMES = ["drafts", "upload-queue", "cache"] as const

export type FleetStoreName = (typeof STORE_NAMES)[number]

let dbPromise: Promise<IDBDatabase> | undefined

function getDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  const request = indexedDB.open(DB_NAME, DB_VERSION)
  request.onupgradeneeded = () => {
    const db = request.result
    for (const name of STORE_NAMES) {
      if (!db.objectStoreNames.contains(name)) db.createObjectStore(name)
    }
  }
  const promise = promisifyRequest(request)
  dbPromise = promise
  promise.then(
    (db) => {
      // Safari kadang menutup koneksi; buka ulang pada pemakaian berikutnya.
      db.onclose = () => {
        dbPromise = undefined
      }
      // Tab lain meng-upgrade DB: tutup koneksi lama agar tidak memblokir.
      db.onversionchange = () => {
        db.close()
        dbPromise = undefined
      }
    },
    () => {
      dbPromise = undefined
    }
  )
  return promise
}

const stores = new Map<FleetStoreName, UseStore>()

export function fleetStore(name: FleetStoreName): UseStore {
  let store = stores.get(name)
  if (!store) {
    store = (txMode, callback) =>
      getDB().then((db) =>
        callback(db.transaction(name, txMode).objectStore(name))
      )
    stores.set(name, store)
  }
  return store
}
