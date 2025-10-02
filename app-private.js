
if(!window.firebaseConfig){ console.warn('firebaseConfig missing.'); }
const app = firebase.initializeApp(window.firebaseConfig || {});
const auth = firebase.auth();
const db = firebase.firestore();

const CLOUDINARY_CLOUD = "dhaokoikh";
const CLOUDINARY_PRESET = "unsigned_preset";

// UI refs
const btnSignOut = document.getElementById('btnSignOut');
const userDisplay = document.getElementById('userDisplay');
const meAvatar = document.getElementById('meAvatar');
const meName = document.getElementById('meName');
const meEmail = document.getElementById('meEmail');
const usersList = document.getElementById('usersList');
const chatArea = document.getElementById('chatArea');
const chatAvatar = document.getElementById('chatAvatar');
const chatName = document.getElementById('chatName');
const chatMeta = document.getElementById('chatMeta');
const feed = document.getElementById('feed');
const msgText = document.getElementById('msgText');
const msgImage = document.getElementById('msgImage');
const btnSend = document.getElementById('btnSend');

let currentUser = null;
let currentChatId = null;
let otherUser = null;
let unsubscribeMessages = null;

// helper to create chat id deterministically for two uids
function chatIdFor(u1,u2){ const a=[u1,u2].sort(); return a[0]+'_'+a[1]; }

// create/update user record in users collection
async function ensureUserDoc(user){
  if(!user) return;
  const docRef = db.collection('users').doc(user.uid);
  const snap = await docRef.get();
  const data = { uid:user.uid, name:user.displayName||'', email:user.email||'', photoURL:user.photoURL||'', lastSeen: firebase.firestore.FieldValue.serverTimestamp() };
  if(!snap.exists){ await docRef.set(data); } else { await docRef.update(data); }
}

// load contacts (all users except current)
function renderUsersList(snapshot, currentUid){
  usersList.innerHTML='';
  snapshot.forEach(doc=>{
    const d = doc.data();
    if(d.uid === currentUid) return;
    const el = document.createElement('div');
    el.className = 'user-item';
    el.innerHTML = `<div class="avatar">${(d.name||d.email||'U').split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase()}</div><div><div style="font-weight:700">${d.name||d.email}</div><div class="meta">${d.email||''}</div></div>`;
    el.addEventListener('click', ()=> openChatWith(d));
    usersList.appendChild(el);
  });
}

// open private chat with user object
function openChatWith(userObj){
  otherUser = userObj;
  currentChatId = chatIdFor(currentUser.uid, otherUser.uid);
  chatArea.style.display='block';
  chatAvatar.textContent = (otherUser.name||otherUser.email||'U').split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase();
  chatName.textContent = otherUser.name || otherUser.email;
  chatMeta.textContent = otherUser.email || '';
  feed.innerHTML = '';

  if(unsubscribeMessages) unsubscribeMessages();

  unsubscribeMessages = db.collection('chats').doc(currentChatId).collection('messages').orderBy('created','asc')
    .onSnapshot(snap=>{
      feed.innerHTML='';
      snap.forEach(doc=>{
        const m = doc.data();
        const post = document.createElement('div');
        post.className = 'post' + (m.senderId === currentUser.uid ? ' right' : '');
        const avatar = document.createElement('div');
        avatar.className = 'avatar';
        avatar.textContent = (m.senderName||'U').split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase();
        const bubble = document.createElement('div');
        bubble.className = 'bubble' + (m.senderId === currentUser.uid ? ' me' : '');
        let html = `<strong>${m.senderName||'User'}</strong><div class="meta">${m.created && m.created.toDate ? m.created.toDate().toLocaleString() : ''}</div>`;
        if(m.text) html += `<div style="margin-top:6px">${m.text}</div>`;
        if(m.image) html += `<div style="margin-top:8px"><img src="${m.image}" style="max-width:320px;border-radius:8px"></div>`;
        bubble.innerHTML = html;
        post.appendChild(avatar);
        post.appendChild(bubble);
        feed.appendChild(post);
      });
      feed.scrollTop = feed.scrollHeight;
    });
}

// send message into current chat
btnSend.addEventListener('click', async ()=>{
  if(!currentChatId) return alert('Open a chat first');
  if(!currentUser) return alert('Please login');
  const text = msgText.value.trim();
  const file = msgImage.files[0];
  if(!text && !file) return alert('Add text or image');
  const message = { senderId: currentUser.uid, senderName: currentUser.displayName||currentUser.email, text:'', created: firebase.firestore.FieldValue.serverTimestamp() };
  try{
    if(file){
      const form = new FormData();
      form.append('file', file);
      form.append('upload_preset', CLOUDINARY_PRESET);
      const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/upload`;
      const res = await fetch(url, { method:'POST', body: form });
      const data = await res.json();
      if(data && data.secure_url) message.image = data.secure_url;
    }
    if(text) message.text = text;
    const msgRef = db.collection('chats').doc(currentChatId).collection('messages');
    await msgRef.add(message);
    // update chat meta for listing (optional)
    await db.collection('chats').doc(currentChatId).set({ participants: [currentUser.uid, otherUser.uid], lastMessage: message.text||'(image)', lastUpdated: firebase.firestore.FieldValue.serverTimestamp() }, { merge:true });
    msgText.value=''; msgImage.value='';
  }catch(err){ alert('Send failed: '+err.message); }
});

// sign-out button
btnSignOut.addEventListener('click', ()=> auth.signOut());

// auth state
let usersUnsub = null;
auth.onAuthStateChanged(async user=>{
  if(user){
    currentUser = user;
    userDisplay.textContent = user.displayName || user.email;
    btnSignOut.style.display = 'inline-block';
    // ensure user doc
    await ensureUserDoc(user);
    // listen to users collection to render contacts
    if(usersUnsub) usersUnsub();
    usersUnsub = db.collection('users').orderBy('name').onSnapshot(snap=> renderUsersList(snap, user.uid));
  } else {
    currentUser = null;
    userDisplay.textContent='';
    btnSignOut.style.display='none';
    if(usersUnsub) { usersUnsub(); usersUnsub = null; }
    // Show instructions: prompt to use sign-in (UI is on index - we expect users to sign in via sign-in page or popup)
    // If no auth UI here, user will use the login flow elsewhere
  }
});
