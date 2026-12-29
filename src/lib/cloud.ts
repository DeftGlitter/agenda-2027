import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, indexedDBLocalPersistence,
  initializeAuth, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteField, doc, getDocs, getFirestore, onSnapshot, writeBatch } from 'firebase/firestore'
import { HEALTH, type Changes, type Flat } from './flat'

/** Identifica el proyecto; no es secreto. Lo que protege los datos son las reglas de Firestore. */
const CONFIG = {
  apiKey: 'AIzaSyDppzOgc6GQvNmvbTy5XfA8yGp5nVicacU',
  authDomain: 'agenda-2027-978b1.firebaseapp.com',
  projectId: 'agenda-2027-978b1',
  storageBucket: 'agenda-2027-978b1.firebasestorage.app',
  messagingSenderId: '171375681671',
  appId: '1:171375681671:web:30411d869416432ddc9822',
}
/** Solo para pruebas: `VITE_EMULATOR=1` usa un Firebase local. */
const EMULATOR = import.meta.env.VITE_EMULATOR === '1'

const app = initializeApp(EMULATOR ? { ...CONFIG, projectId: 'demo-agenda', apiKey: 'demo' } : CONFIG)
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
const db = getFirestore(app)
if (EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8085)
}

const pieces = (uid: string) => collection(db, 'users', uid, 'agenda')

export const watchUser = (cb: (u: User | null) => void) => onAuthStateChanged(auth, cb)
export const leave = () => signOut(auth)
export async function enter() {
  if (EMULATOR) {
    const email = localStorage.getItem('emulator.email') ?? 'yo@example.com'
    await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })))
    return
  }
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await signInWithPopup(auth, provider, browserPopupRedirectResolver)
}

/** `ready` es falso si la cuenta aún no tiene agenda, o si se borró desde otro dispositivo. */
export interface Remote { flat: Flat; health: boolean; ready: boolean }

/** Avisa solo de datos confirmados por el servidor, nunca de escrituras propias a medio enviar. */
export function listen(uid: string, onData: (r: Remote) => void, onError: (code: string) => void) {
  return onSnapshot(pieces(uid), { includeMetadataChanges: true }, (snap) => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return
    const flat: Flat = {}
    let health = false
    let ready = false
    snap.forEach((d) => {
      if (d.id === 'cuenta') { ready = true; health = d.data().bienestar === true }
      else flat[d.id] = (d.data().piezas ?? {}) as Record<string, string>
    })
    onData({ flat, health, ready })
  }, (e) => onError(e.code))
}

/** Se resuelve cuando el servidor confirma. */
export async function send(uid: string, changes: Changes, first = false) {
  const batch = writeBatch(db)
  if (first) batch.set(doc(pieces(uid), 'cuenta'), { bienestar: false })
  for (const [id, keys] of Object.entries(changes)) {
    const piezas = Object.fromEntries(Object.entries(keys).map(([k, v]) => [k, v === null ? deleteField() : v]))
    batch.set(doc(pieces(uid), id), { piezas }, { merge: true })
  }
  await batch.commit()
}
/** Al dejar de compartir el bienestar se borra de la nube; cada dispositivo conserva el suyo. */
export async function setHealth(uid: string, on: boolean) {
  const batch = writeBatch(db)
  batch.set(doc(pieces(uid), 'cuenta'), { bienestar: on }, { merge: true })
  if (!on) batch.delete(doc(pieces(uid), HEALTH))
  await batch.commit()
}
export async function wipe(uid: string) {
  const all = await getDocs(pieces(uid))
  const batch = writeBatch(db)
  all.forEach((d) => batch.delete(d.ref))
  await batch.commit()
}
