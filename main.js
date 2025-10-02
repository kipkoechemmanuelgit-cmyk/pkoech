
const downloads = [
  {id:'skymax', title:'Skymax App', desc:'Community app - post jobs & skills', img:'assets/images/skymax.png', file:'assets/downloads/skymax.apk'}
];
function renderDownloads(){ const g=document.getElementById('downloadsGrid'); if(!g) return; g.innerHTML=''; downloads.forEach(d=>{ const el=document.createElement('div'); el.className='download-item'; el.innerHTML=`<img src="${d.img}" alt="${d.title}"><h3>${d.title}</h3><p class="muted">${d.desc}</p><p><a class="btn small" href="${d.file}" download>Download</a></p>`; g.appendChild(el); }); }
renderDownloads();
