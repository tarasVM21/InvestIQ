import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  GoogleAuthProvider,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  connectDatabaseEmulator,
  getDatabase,
  ref,
  onValue,
  runTransaction,
} from 'firebase/database';
import { compareAndSwap, pack, unpack } from './sync';

const mock = import.meta.env.MODE === 'emulator' && location.hostname === '127.0.0.1';
export const enabled = mock || location.origin === 'https://tarasvm21.github.io';
// Public Firebase web configuration. Database access is defined in database.rules.json.
const config = mock
  ? {
      projectId: 'demo-investiq',
      apiKey: 'demo',
      appId: 'demo-investiq',
      authDomain: 'demo-investiq.firebaseapp.com',
      databaseURL: 'https://demo-investiq-default-rtdb.firebaseio.com',
    }
  : {
      apiKey: 'AIzaSyB7qc-0XStIpJClgvfwoO0RZjEhslQsE9k',
      authDomain: 'investiq-da333.firebaseapp.com',
      databaseURL: 'https://investiq-da333-default-rtdb.europe-west1.firebasedatabase.app',
      projectId: 'investiq-da333',
      appId: '1:855609554041:web:3736c03823c933d60c50a8',
    };
let auth, db;
if (enabled) {
  const app = initializeApp(config, 'investiq');
  auth = initializeAuth(app, {
    persistence: browserSessionPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  if (mock) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  db = getDatabase(app);
  if (mock) connectDatabaseEmulator(db, '127.0.0.1', 9000);
}
export function watchAuth(callback) {
  if (!enabled) return;
  return onAuthStateChanged(auth, (user) => {
    if (!user) return callback(null);
    const profile = user.providerData.find((x) => x.providerId === 'google.com');
    if (!profile || !user.emailVerified) {
      signOut(auth);
      return;
    }
    callback({
      id: user.uid,
      name: profile.displayName || user.email,
      email: user.email,
      provider: 'google',
      picture: profile.photoURL,
    });
  });
}
export async function login() {
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, google);
}
export const leave = () => signOut(auth);
function own(id) {
  if (!id || auth.currentUser?.uid !== id) throw Error('session');
  return ref(db, 'ledgers/' + id);
}
export function watchBook(id, update, connected, fail) {
  const off = onValue(
    own(id),
    (snap) => {
      if (auth.currentUser?.uid !== id) return;
      try {
        update(unpack(snap.val()));
      } catch {
        fail();
      }
    },
    fail,
  );
  const status = onValue(ref(db, '.info/connected'), (s) => connected(s.val() === true));
  return () => {
    off();
    status();
  };
}
export async function saveBook(id, version, book) {
  const record = pack(version, book);
  const result = await runTransaction(own(id), (current) => compareAndSwap(current, record), {
    applyLocally: false,
  });
  if (!result.committed) throw Error('conflict');
  return unpack(result.snapshot.val());
}
