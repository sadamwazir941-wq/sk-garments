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
      if (d.name && d.price) arr.push({ id: doc.id, name: d.name, price: Number(d.price), category: d.category || 'women', desc: d.desc || d.description || '', img: d.img || d.image || '', images: d.images || null, stock: d.stock });
    });
    var s = document.getElementById('dbStatus');
    if (arr.length) {
      firestoreProducts = arr;
      if (s) s.textContent = '✅ Firestore products loaded: ' + arr.length;
      if (typeof renderProducts === 'function') renderProducts(); renderAdminProducts(); loadOrders();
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

// ---- Admin: products CRUD + stock ----
function escHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function requireAdmin(){if(!fbAuth||!fbAuth.currentUser){alert('Pehle Admin Login karo (sadamwazir941@gmail.com)');return false;}return true;}
function saveFirestoreProduct(){
  if(!requireAdmin()||!fbDb)return;
  var id=document.getElementById('fpId').value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'-');
  var name=document.getElementById('fpName').value.trim();
  var price=Number(document.getElementById('fpPrice').value);
  if(!id||!name||!price){alert('ID, Name aur Price lazmi hain');return;}
  var data={name:name,price:price,category:document.getElementById('fpCategory').value,desc:document.getElementById('fpDesc').value.trim(),img:document.getElementById('fpImg').value.trim(),stock:Number(document.getElementById('fpStock').value||0),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  fbDb.collection('products').doc(id).set(data,{merge:true}).then(function(){alert('✅ Product saved: '+id);loadFirestoreProducts();}).catch(function(e){alert('❌ Save failed: '+e.message);});
}
function editFirestoreProduct(id){
  var p=(firestoreProducts||[]).find(function(x){return x.id===id;});
  if(!p)return;
  document.getElementById('fpId').value=p.id;
  document.getElementById('fpName').value=p.name||'';
  document.getElementById('fpPrice').value=p.price||'';
  document.getElementById('fpCategory').value=p.category||'women';
  document.getElementById('fpDesc').value=p.desc||'';
  document.getElementById('fpImg').value=p.img||'';
  document.getElementById('fpStock').value=(p.stock==null?0:p.stock);
  document.getElementById('fpName').focus();
}
function deleteFirestoreProduct(id){
  if(!requireAdmin()||!fbDb)return;
  if(!confirm('Delete product '+id+'?'))return;
  fbDb.collection('products').doc(id).delete().then(function(){alert('🗑️ Deleted: '+id);loadFirestoreProducts();}).catch(function(e){alert('❌ Delete failed: '+e.message);});
}
function changeStock(id,delta){
  if(!requireAdmin()||!fbDb)return;
  var ref=fbDb.collection('products').doc(id);
  fbDb.runTransaction(function(tx){return tx.get(ref).then(function(doc){var cur=Number((doc.data()||{}).stock||0);tx.update(ref,{stock:Math.max(0,cur+delta)});});}).then(function(){loadFirestoreProducts();}).catch(function(e){alert('❌ Stock failed: '+e.message);});
}
function renderAdminProducts(){
  var box=document.getElementById('adminProductList');if(!box)return;
  var list=firestoreProducts||[];
  if(!list.length){box.innerHTML='<p>No Firestore products yet.</p>';return;}
  box.innerHTML=list.map(function(p){var st=(p.stock==null?'—':p.stock);return '<div style="border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin:8px 0"><strong>'+escHtml(p.name)+'</strong> ('+escHtml(p.id)+') — Rs '+escHtml(p.price)+' — Stock: <strong>'+escHtml(st)+'</strong><br><button class="btn" style="background:#111827;color:#fde68a" onclick="editFirestoreProduct(\''+p.id+'\')">✏️ Edit</button> <button class="btn" style="background:#fee2e2;color:#991b1b" onclick="deleteFirestoreProduct(\''+p.id+'\')">🗑️ Delete</button> <button class="btn" style="background:#dcfce7;color:#166534" onclick="changeStock(\''+p.id+'\',1)">Stock +</button> <button class="btn" style="background:#fef9c3;color:#854d0e" onclick="changeStock(\''+p.id+'\',-1)">Stock −</button></div>';}).join('');
}
// ---- Orders ----
function loadOrders(){
  var box=document.getElementById('adminOrderList');if(!box||!fbDb)return;
  if(!fbAuth||!fbAuth.currentUser){box.innerHTML='<p>Login karo to see orders (admin only).</p>';return;}
  box.innerHTML='<p>Loading orders...</p>';
  fbDb.collection('orders').orderBy('createdAt','desc').limit(50).get().then(function(snap){
    if(snap.empty){box.innerHTML='<p>No orders yet.</p>';return;}
    var html='';
    snap.forEach(function(doc){var o=doc.data()||{};var items=(o.items||[]).map(function(i){return escHtml(i.name)+' x'+escHtml(i.qty);}).join(', ');
      html+='<div style="border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin:8px 0"><strong>'+escHtml(o.name||'Customer')+'</strong> — '+escHtml(o.phone||'')+'<br>'+escHtml(o.address||'')+'<br>'+items+'<br>Total: <strong>Rs '+escHtml(o.total||0)+'</strong> — Status: <strong>'+escHtml(o.status||'pending')+'</strong><br><select onchange="updateOrderStatus(\''+doc.id+'\',this.value)"><option value="">Change status</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></div>';});
    box.innerHTML=html;
  }).catch(function(e){box.innerHTML='<p>⚠️ Orders load failed: '+escHtml(e.message)+'</p>';});
}
function updateOrderStatus(id,status){
  if(!status||!requireAdmin()||!fbDb)return;
  fbDb.collection('orders').doc(id).update({status:status}).then(function(){loadOrders();}).catch(function(e){alert('❌ Order update failed: '+e.message);});
}
function saveOrderToFirestore(order){
  if(!fbDb)return Promise.reject(new Error('Firebase not loaded'));
  order.status='pending';
  order.createdAt=firebase.firestore.FieldValue.serverTimestamp();
  return fbDb.collection('orders').add(order);
}
