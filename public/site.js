'use strict';
const data = window.PORTFOLIO_DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const esc = escapeHtml;
const tags = values => values.map(t=>'<span>'+esc(t)+'</span>').join('');
const byPage=document.body.dataset.page;
const routes=[['index.html','Accueil','home'],['projets.html','Projets','projects'],['competences.html','Compétences','skills'],['parcours.html','Parcours','career']];
const nav=$('#site-header');
if(nav)nav.innerHTML='<div class="nav-inner"><a class="brand" href="index.html"><span class="monogram">ak<span>.</span></span><span class="brand-name">Abdrahamane<b>KONATE<span>.</span></b></span></a><nav id="nav" aria-label="Navigation principale">'+routes.map(([url,label,page])=>'<a href="'+url+'" '+((byPage===page||byPage==='project'&&page==='projects')?'aria-current="page"':'')+'>'+label+'</a>').join('')+'<a class="mobile-contact" href="contact.html">Contact</a></nav><div class="nav-end"><button class="icon-button" id="theme" type="button" aria-label="Changer le thème">☾</button><a class="nav-contact" href="contact.html">Échangeons <span>↗</span></a><button type="button" class="icon-button menu-button" id="menu" aria-controls="nav" aria-expanded="false" aria-label="Afficher le menu">☰</button></div></div>';
const footer=$('#site-footer');
if(footer)footer.innerHTML='<div class="container footer-inner"><a class="brand" href="index.html"><span class="monogram">ak<span>.</span></span></a><div><b>Abdrahamane KONATE</b><p>Full Stack & DevOps · '+new Date().getFullYear()+'</p></div><div class="footer-links"><a href="contact.html">Contact</a><a href="'+esc(data.profile.github)+'" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="confidentialite.html">Confidentialité</a></div></div>';
function theme(value) {
  document.documentElement.dataset.theme=value;
  const btn=$('#theme'); if(btn){btn.textContent=value==='dark'?'☀':'☾';btn.setAttribute('aria-label',value==='dark'?'Activer le thème clair':'Activer le thème sombre');btn.setAttribute('aria-pressed',String(value==='dark'));}
}
let saved='dark';try{saved=localStorage.getItem('ak-v2-theme')||'dark';}catch{}
theme(saved==='light'?'light':'dark');
$('#theme')?.addEventListener('click',()=>{let value=document.documentElement.dataset.theme==='dark'?'light':'dark';theme(value);try{localStorage.setItem('ak-v2-theme',value)}catch{}});
const menu=$('#menu'), menuNav=$('#nav');
function closeMenu(){menuNav?.classList.remove('open');menu?.setAttribute('aria-expanded','false');if(menu)menu.textContent='☰'}
menu?.addEventListener('click',()=>{const open=menuNav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'×':'☰'});
$$('#nav a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

const artContent={
 automation:'<div class="art-terminal"><div class="mini-top"><i></i><i></i><i></i><span>control-node</span></div><div><span class="prompt">$</span> ansible webservers -m ping</div><div class="term-ok">web-server-1 <b>pong ✓</b></div><div class="term-ok">web-server-2 <b>pong ✓</b></div></div>',
 network:'<div class="art-network"><div class="net-router">⇄ <b>Routeur</b></div><div class="net-lines"></div><div class="net-end"><span>VLAN 10</span><span>VLAN 20</span><span>VLAN 30</span></div></div>',
 app:'<div class="art-window"><div class="mini-top"><i></i><i></i><i></i><span>Application web</span></div><div class="app-layout"><div class="app-side"><i></i><i></i><i></i></div><div class="app-main"><b>React interface</b><div class="app-line"></div><div class="app-tiles"><span>API</span><span>SQL</span></div></div></div></div>',
 database:'<div class="art-pipeline"><span><b>React</b><small>Client</small></span><i>→</i><span><b>REST</b><small>Spring Boot</small></span><i>→</i><span><b>SQL</b><small>PostgreSQL</small></span></div>',
 cloud:'<div class="art-pipeline"><span><b>CI</b><small>Tests</small></span><i>→</i><span><b>Docker</b><small>Image</small></span><i>→</i><span><b>Ops</b><small>Logs</small></span></div>',
 shop:'<div class="art-pipeline"><span><b>▦</b><small>Produits</small></span><span><b>▤</b><small>Stocks</small></span><span><b>◉</b><small>Utilisateurs</small></span></div>'
};
const captions={automation:'Infrastructure automatisée',network:'Topologie réseau',app:'Architecture applicative',database:'Données & API',cloud:'Cycle de déploiement',shop:'Gestion commerciale'};
function visual(p,large=false){const type=p.slug==='ecommerce'?'shop':p.visual;return '<div class="project-art art-'+esc(type)+(large?' large':'')+'" aria-label="Illustration technique du projet"><div class="art-head"><span><i></i>'+esc(captions[type]||'Architecture')+'</span><span>↗</span></div>'+ (artContent[type]||artContent.app)+'<div class="art-caption">'+esc(p.tags.slice(0,3).join(' · '))+'</div></div>'}
function card(p){const link='projet.html?slug='+encodeURIComponent(p.slug);return '<article class="project-card"><a class="art-link" href="'+link+'" aria-label="Consulter '+esc(p.title)+'">'+visual(p)+'</a><div class="project-content"><div class="card-meta"><span>'+esc(p.category)+'</span><small>'+esc(p.status)+'</small></div><h3><a href="'+link+'">'+esc(p.title)+'</a></h3><p>'+esc(p.summary)+'</p><div class="tags">'+tags(p.tags)+'</div><a class="project-link" href="'+link+'">Voir le projet <span>↗</span></a></div></article>'}
const featured=$('#featured-projects');if(featured)featured.innerHTML=data.projects.filter(p=>p.featured).map(card).join('');
const projectGrid=$('#projects-grid');
if(projectGrid){
  const search=$('#search'), filters=$('#project-filters');
  const cats=['Tous',...new Set(data.projects.map(p=>p.category))]; let selected='Tous';
  filters.innerHTML=cats.map(c=>'<button class="filter" type="button" data-category="'+esc(c)+'" aria-pressed="'+(c==='Tous')+'">'+esc(c)+'</button>').join('');
  const normal=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function render(){const q=normal(search.value.trim());const list=data.projects.filter(p=>(selected==='Tous'||p.category===selected)&&(!q||normal([p.title,p.summary,p.category,...p.tags].join(' ')).includes(q)));projectGrid.innerHTML=list.map(card).join('');$('#project-count').textContent=list.length+' projet'+(list.length===1?'':'s');$('#empty-projects').hidden=list.length>0;}
  $$('.filter',filters).forEach(btn=>btn.addEventListener('click',()=>{selected=btn.dataset.category;$$('.filter',filters).forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));render()}));search.addEventListener('input',render);$('#reset-filter').addEventListener('click',()=>{search.value='';selected='Tous';$$('.filter',filters).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category==='Tous')));render()});render();
}
const detail=$('#project-detail');
if(detail){
  const slug=new URLSearchParams(location.search).get('slug');const p=data.projects.find(x=>x.slug===slug);
  if(!p){detail.innerHTML='<div class="empty"><h1>Projet introuvable.</h1><p>Retourne à la liste de mes réalisations.</p><a class="button primary" href="projets.html">Voir les projets ↗</a></div>';}
  else{
    document.title=p.title+' — Abdrahamane KONATE';
    detail.innerHTML='<a class="back-link" href="projets.html">← Toutes les réalisations</a><div class="detail-grid"><div><p class="eyebrow"><i></i>'+esc(p.category)+' · '+esc(p.status)+'</p><h1>'+esc(p.title)+'<span class="accent">.</span></h1><p class="detail-lead">'+esc(p.summary)+'</p><div class="tags">'+tags(p.tags)+'</div></div>'+visual(p,true)+'</div><div class="detail-body"><h2>Contexte et réalisation</h2><p>'+esc(p.body)+'</p><h3>Technologies mobilisées</h3><div class="tags">'+tags(p.tags)+'</div><div class="detail-actions"><a class="button primary" href="contact.html">Échanger sur ce projet ↗</a>'+(p.link&&/^https:\/\//.test(p.link)?'<a class="button secondary" href="'+esc(p.link)+'" rel="noopener noreferrer" target="_blank">Voir le dépôt ↗</a>':'')+'</div></div><h2 class="related-title">Autres réalisations</h2><div class="project-grid">'+data.projects.filter(x=>x.slug!==slug).slice(0,3).map(card).join('')+'</div>';
  }
}
const skillGrid=$('#skills-grid');
if(skillGrid){const icons={terminal:'>_',workflow:'⇄',package:'▣',code:'</>',cloud:'☁',database:'▤'};skillGrid.innerHTML=data.profile.skills.map(s=>'<article class="skill"><div class="skill-icon">'+esc(icons[s.icon]||'✣')+'</div><h3>'+esc(s.name)+'</h3><div class="tags">'+tags(s.items)+'</div></article>').join('')}
function timeline(items,key){return items.map(x=>'<article class="timeline-item"><span class="timeline-date">'+esc(x.period)+'</span><h3>'+esc(x.title)+'</h3><p class="timeline-org">'+esc(x[key])+'</p><p>'+esc(x.detail)+'</p></article>').join('')}
if($('#experience-list'))$('#experience-list').innerHTML=timeline(data.profile.experience,'company');
if($('#education-list'))$('#education-list').innerHTML=timeline(data.profile.education,'school');
if($('#about-text'))$('#about-text').textContent=data.profile.about;
const steps=$$('.workflow-step'), stage=$('#stage-detail');
if(steps.length&&stage){
 const content={
  code:['Code & collaboration','Git, Git Flow, API REST et tests : structurer une application et préparer ses évolutions.','git status\ngit add .\ngit commit -m "Mise à jour"'],
  test:['Validation & tests','Contrôler le contenu, la syntaxe du playbook et les changements avant le déploiement.','python3 generate.py\nansible-playbook output/playbook.yml --syntax-check'],
  deploy:['Automatisation','Ansible déploie les fichiers du portfolio sur les deux nœuds Ubuntu via SSH.','ansible webservers -m ping\nansible-playbook -i inventory.ini output/playbook.yml'],
  operate:['Exploitation & contrôle','Vérifier la réponse HTTP, inspecter les journaux et améliorer le service.','curl -I http://web-server:8081\nsystemctl status apache2']
 };
 function step(id){const [title,description,code]=content[id];$('#stage-title').textContent=title;$('#stage-description').textContent=description;$('#stage-code').textContent=code;steps.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.step===id)))}
 steps.forEach(b=>b.addEventListener('click',()=>step(b.dataset.step)));step('deploy');
}
if(byPage==='thanks'){
 let receipt=null;try{receipt=JSON.parse(sessionStorage.getItem('ak-contact-receipt')||'null');sessionStorage.removeItem('ak-contact-receipt')}catch{}
 if(receipt?.ok){$('#thanks-title').textContent='Message transmis.';$('#thanks-text').textContent=receipt.mode==='callback'?(receipt.smsQueued?'Ta demande de rappel a été transmise par e-mail et l’alerte SMS a été acceptée.':'Ta demande de rappel a été transmise par e-mail. L’alerte SMS n’est pas confirmée.'):'Ta demande a été transmise au service de messagerie. Merci pour ton intérêt.';}else{$('#thanks-title').textContent='Contact.';$('#thanks-text').textContent='Cette page confirme une demande uniquement après un envoi accepté. Pour envoyer un message, utilise le formulaire.'}
}
