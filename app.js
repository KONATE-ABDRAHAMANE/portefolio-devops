'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const data = {
  profile: {email: $('#email-address').textContent.trim()},
  projects: $$('.project-card').map(card => ({
    slug: card.dataset.project,
    category: card.dataset.category,
    status: $('.project-status', card).textContent.trim(),
    title: $('.project-title', card).textContent.trim(),
    summary: $('.project-summary', card).textContent.trim(),
    body: card.dataset.body,
    tags: $$('.tags span', card).map(tag => tag.textContent.trim()),
    link: card.dataset.link || null
  }))
};
const root = document.documentElement;
const themeButton = $('#theme-toggle');
function applyTheme(theme) {
  root.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
  themeButton.setAttribute('aria-label', theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre');
  themeButton.textContent = theme === 'dark' ? '☀' : '☾';
}
let savedTheme = 'light';
try { savedTheme = localStorage.getItem('ak-theme') || 'light'; } catch {}
applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
themeButton.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  try { localStorage.setItem('ak-theme', theme); } catch {}
});

const menu = $('#nav-toggle');
const nav = $('#navigation');
function closeMenu() {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.textContent = '☰';
}
menu.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(isOpen));
  menu.textContent = isOpen ? '×' : '☰';
});
$$('#navigation a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

/* Filtrage réel des projets ; aucun chargement réseau. */
const cards = $$('.project-card');
const filters = $$('.filter');
const search = $('#project-search');
const empty = $('#empty-projects');
const resultCount = $('#project-count');
let category = 'Tous';
const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function filterProjects() {
  const q = normalize(search.value.trim());
  let visible = 0;
  cards.forEach(card => {
    const p = data.projects.find(p => p.slug === card.dataset.project);
    const matches = (category === 'Tous' || p.category === category) && (!q || normalize([p.title,p.category,p.summary,p.body,...p.tags].join(' ')).includes(q));
    card.hidden = !matches;
    if (matches) visible++;
  });
  resultCount.textContent = visible + (visible === 1 ? ' projet' : ' projets');
  empty.hidden = visible !== 0;
}
filters.forEach(button => button.addEventListener('click', () => {
  category = button.dataset.filter;
  filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  filterProjects();
}));
search.addEventListener('input', filterProjects);
$('#reset-projects').addEventListener('click', () => {
  search.value = ''; category = 'Tous';
  filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === 'Tous')));
  filterProjects();
});

const modal = $('#project-dialog');
const modalClose = $('#dialog-close');
let lastTrigger;
function showProject(slug, trigger) {
  const project = data.projects.find(p => p.slug === slug);
  if (!project) return;
  lastTrigger = trigger;
  $('#dialog-category').textContent = project.category + ' · ' + project.status;
  $('#dialog-title').textContent = project.title;
  $('#dialog-summary').textContent = project.summary;
  $('#dialog-body').textContent = project.body;
  const tags = $('#dialog-tags');
  tags.replaceChildren(...project.tags.map(tag => {
    const span = document.createElement('span'); span.textContent = tag; return span;
  }));
  const proof = $('#dialog-proof');
  if (project.link && /^https:\/\//.test(project.link)) {
    proof.href = project.link; proof.textContent = 'Consulter le projet ↗'; proof.hidden = false;
  } else {
    proof.removeAttribute('href'); proof.hidden = true;
  }
  if (typeof modal.showModal === 'function') modal.showModal();
  else modal.setAttribute('open', '');
  modalClose.focus();
}
$$('[data-open-project]').forEach(button => button.addEventListener('click', () => showProject(button.dataset.openProject, button)));
function closeDialog() {
  if (typeof modal.close === 'function') modal.close();
  else { modal.removeAttribute('open'); if (lastTrigger) lastTrigger.focus(); }
}
modalClose.addEventListener('click', closeDialog);
modal.addEventListener('click', event => { if (event.target === modal) closeDialog(); });
modal.addEventListener('close', () => { if (lastTrigger) lastTrigger.focus(); });

/* Le formulaire prépare un mail local ; pas d'API ni de fausse confirmation d'envoi. */
const form = $('#contact-form');
const contactStatus = $('#contact-status');
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const values = new FormData(form);
  const subject = String(values.get('subject')).trim();
  const body = 'Bonjour Abdrahamane,\n\n' + String(values.get('message')).trim() +
    '\n\nCordialement,\n' + String(values.get('name')).trim() + '\n' + String(values.get('email')).trim();
  const url = 'mailto:' + data.profile.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  contactStatus.textContent = 'Le message est préparé. Termine son envoi dans ton application de messagerie.';
  window.location.href = url;
});
$('#copy-email').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(data.profile.email);
    $('#copy-status').textContent = 'Adresse copiée.';
  } catch {
    const text = $('#email-address');
    if (window.getSelection) {
      const range = document.createRange(); range.selectNodeContents(text);
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    }
    $('#copy-status').textContent = 'Sélectionne et copie l’adresse affichée.';
  }
});

$('#year').textContent = new Date().getFullYear();
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        $$('#navigation a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
      }
    });
  }, {rootMargin:'-22% 0px -52% 0px'});
  $$('main section[id]').forEach(section => observer.observe(section));
}
