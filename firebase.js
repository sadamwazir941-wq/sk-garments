// SK Garments - Firebase web configuration (public client config, no private key)
const firebaseConfig = {
  apiKey: "AIzaSyBFjDBVS2ql3KZ5q1ThuaQ0gRvW1FChBvY",
  authDomain: "sk-garments-94466.firebaseapp.com",
  projectId: "sk-garments-94466",
  storageBucket: "sk-garments-94466.firebasestorage.app",
  messagingSenderId: "1076394060424",
  appId: "1:1076394060424:web:9d50714fb2e25a52d1cd3d",
  measurementId: "G-03QD8YZR5S"
};
let fbAuth = null;
let fbDb = null;
try {
  if (window.firebase) {
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    fbAuth = firebase.auth();
    fbDb = firebase.firestore();
    fbAuth.onAuthStateChanged(function (u) {
      var s = document.getElementById('authStatus');
      if (s) s.textContent = u ? ('✅ Logged in: ' + u.email) : 'Not logged in. Login with Firebase admin email/password.';
    });
  }
} catch (e) { console.log('Firebase init fallback', e); }
function adminLogin() {
  if (!fbAuth) { alert('Firebase not loaded'); return; }
  var em = document.getElementById('adminEmail').value.trim();
  var pw = document.getElementById('adminPassword').value;
  fbAuth.signInWithEmailAndPassword(em, pw)
    .then(function () { document.getElementById('authStatus').textContent = '✅ Logged in: ' + em; })
    .catch(function (e) { document.getElementById('authStatus').textContent = '❌ Login failed: ' + e.message; });
}
function adminLogout() { if (fbAuth) fbAuth.signOut(); }
function loadFirestoreProducts() {
  if (!fbDb) return;
  fbDb.collection('products').get().then(function (snap) {
    var arr = [];
    snap.forEach(function (doc) {
      var d = doc.data() || {};
      if (d.name && d.price) arr.push({ id: doc.id, name: d.name, price: Number(d.price), category: d.category || 'women', desc: d.desc || d.description || '', img: d.img || d.image || '', images: d.images || null });
    });
    var s = document.getElementById('dbStatus');
    if (arr.length) {
      firestoreProducts = arr;
      if (s) s.textContent = '✅ Firestore products loaded: ' + arr.length;
      if (typeof renderProducts === 'function') renderProducts();
    } else if (s) {
      s.textContent = 'ℹ️ Firestore connected, no products in database yet — showing default LULUSAR/Tawakal fallback.';
    }
  }).catch(function (e) {
    var s = document.getElementById('dbStatus');
    if (s) s.textContent = '⚠️ Firestore read fallback (check rules/collection): ' + e.message + ' — showing default products.';
    console.log('Firestore fallback', e);
  });
}
window.addEventListener('load', function () { loadFirestoreProducts(); });
