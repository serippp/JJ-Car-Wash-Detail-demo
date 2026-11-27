'use strict';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const wideScreen = matchMedia('(min-width: 951px) and (pointer: fine)');
const header = document.querySelector('.header');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navegacao');
const progress = document.querySelector('.progress');
const hero = document.querySelector('.hero');
const heroFilm = document.querySelector('.hero-film');
const heroVideo = document.querySelector('#hero-video');
const motionToggle = document.querySelector('.motion-toggle');
const mediaDialog = document.querySelector('#media-dialog');
const mediaContent = document.querySelector('#media-content');
const mediaTitle = document.querySelector('#media-title');
const dialogNav = document.querySelector('.dialog-nav');
const photoLinks = [...document.querySelectorAll('[data-photo]')];
let activePhoto = 0;
let opener;
let heroVisible = true;
let heroPausedByUser = false;

function closeMenu() {
  header.classList.remove('menu-open');
  menu.setAttribute('aria-expanded', 'false');
}

menu.hidden = false;
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(header.classList.toggle('menu-open')));
});
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('click', (event) => {
  if (!header.contains(event.target)) closeMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

let updatingScroll = false;
function updateScroll() {
  updatingScroll = false;
  const scrollable = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = 'scaleX(' + (scrollable > 0 ? Math.min(1, scrollY / scrollable) : 0) + ')';
  const depth = wideScreen.matches && !motion.matches && scrollY < hero.offsetHeight
    ? Math.min(26, Math.max(0, scrollY * .055)) : 0;
  heroFilm.style.translate = '0 ' + depth + 'px';
}
function scheduleScroll() {
  if (updatingScroll) return;
  updatingScroll = true;
  requestAnimationFrame(updateScroll);
}
addEventListener('scroll', scheduleScroll, { passive: true });
addEventListener('resize', scheduleScroll);
motion.addEventListener('change', scheduleScroll);
wideScreen.addEventListener('change', scheduleScroll);
updateScroll();

if (!motion.matches && scrollY < 16 && (!location.hash || location.hash === '#inicio')) {
  document.body.classList.add('entering');
  setTimeout(() => document.body.classList.remove('entering'), 1600);
}

if ('IntersectionObserver' in window && typeof Element.prototype.animate === 'function') {
  const reveal = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (motion.matches) continue;
      const compact = target.matches('.service-row, .gallery-item, .film-card');
      const position = [...target.parentElement.children].indexOf(target);
      target.animate([
        { clipPath: 'inset(0 -6px ' + (compact ? '47%' : '28%') + ' -6px)', transform: 'translateY(18px)', opacity: .4 },
        { clipPath: 'inset(-6px)', transform: 'translateY(0)', opacity: 1 }
      ], { duration: 630, delay: compact ? Math.min(225, position * 67) : 0, easing: 'cubic-bezier(.2,.72,.22,1)' });
    }
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach((element) => reveal.observe(element));
}

function updateMotionControl(playing) {
  motionToggle.setAttribute('aria-label', playing ? 'Pausar vídeo de fundo' : 'Reproduzir vídeo de fundo');
  motionToggle.firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
}

async function playHero() {
  if (!heroVideo.hasAttribute('src')) heroVideo.src = heroVideo.dataset.src;
  try {
    await heroVideo.play();
  } catch {
    updateMotionControl(false);
  }
}

function syncHero() {
  if (heroVisible && !heroPausedByUser && !motion.matches && !mediaDialog.open && !document.hidden) {
    void playHero();
  } else {
    heroVideo.pause();
  }
}

heroVideo.addEventListener('playing', () => {
  heroVideo.parentElement.classList.add('is-playing');
  updateMotionControl(true);
});
heroVideo.addEventListener('pause', () => updateMotionControl(false));
heroVideo.addEventListener('error', () => {
  heroVideo.parentElement.classList.remove('is-playing');
  updateMotionControl(false);
});
motionToggle.hidden = false;
motionToggle.addEventListener('click', () => {
  if (heroVideo.paused) {
    heroPausedByUser = false;
    void playHero();
  } else {
    heroPausedByUser = true;
    heroVideo.pause();
  }
});
motion.addEventListener('change', () => {
  if (motion.matches) heroVideo.parentElement.classList.remove('is-playing');
  syncHero();
});
document.addEventListener('visibilitychange', syncHero);
if ('IntersectionObserver' in window) {
  const observeHero = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncHero();
  }, { threshold: .15 });
  observeHero.observe(heroFilm);
} else {
  syncHero();
}

const filters = document.querySelector('.filters');
const priceRows = [...document.querySelectorAll('[data-service]')];
const filterStatus = document.querySelector('#filter-status');
let currentFilter = 'todos';

function applyFilter(category) {
  if (category === currentFilter) return;
  currentFilter = category;
  filters.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  });
  let shown = 0;
  for (const row of priceRows) {
    row.hidden = category !== 'todos' && row.dataset.category !== category;
    if (row.hidden) continue;
    if (!motion.matches && typeof row.animate === 'function') {
      row.animate([{ opacity: .35, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, delay: Math.min(160, shown * 17), easing: 'ease-out' });
    }
    shown += 1;
  }
  filterStatus.textContent = shown + (shown === 1 ? ' serviço apresentado.' : ' serviços apresentados.');
  scheduleScroll();
}

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (button) applyFilter(button.dataset.filter);
});
document.querySelectorAll('.service-row').forEach((link) => {
  link.addEventListener('click', () => applyFilter(link.dataset.category));
});

const booking = document.querySelector('#booking-form');
const service = document.querySelector('#servico');
const selectedPrice = document.querySelector('#selected-price');
const photos = document.querySelector('#fotos');
const photoStatus = document.querySelector('#file-status');
const formMessage = document.querySelector('.form-message');
const priceByService = new Map(priceRows.map((row) => [row.dataset.service, row.cells[1].textContent]));

function updatePrice() {
  selectedPrice.textContent = priceByService.get(service.value) || '';
}
service.addEventListener('change', updatePrice);
document.querySelectorAll('[data-select]').forEach((link) => {
  link.addEventListener('click', () => {
    service.value = link.dataset.select;
    updatePrice();
  });
});

photos.addEventListener('change', () => {
  const selected = [...photos.files];
  let error = '';
  if (selected.length > 3) error = 'Selecione até três fotografias.';
  else if (selected.some((file) => !file.type.startsWith('image/') && (file.type || !/\.(heic|heif|jpe?g|png|webp|avif|gif|bmp|tiff?)$/i.test(file.name)))) {
    error = 'Selecione apenas ficheiros de imagem.';
  }
  if (error) photos.value = '';
  photoStatus.toggleAttribute('data-error', Boolean(error));
  photos.setCustomValidity(error);
  photoStatus.textContent = error || (selected.length ? selected.length + (selected.length === 1 ? ' fotografia selecionada.' : ' fotografias selecionadas.') : '');
  if (error) photos.reportValidity();
});
photos.addEventListener('click', () => {
  if (!photos.validity.customError) return;
  photos.setCustomValidity('');
  photoStatus.removeAttribute('data-error');
  photoStatus.textContent = '';
});
booking.addEventListener('submit', (event) => {
  event.preventDefault();
  formMessage.hidden = false;
  formMessage.focus({ preventScroll: true });
});
booking.addEventListener('input', () => { formMessage.hidden = true; });
updatePrice();
booking.hidden = false;

function showPhoto(index, animate = false) {
  activePhoto = (index + photoLinks.length) % photoLinks.length;
  const link = photoLinks[activePhoto];
  const image = new Image();
  image.src = link.href;
  image.alt = link.querySelector('img').alt;
  mediaTitle.textContent = link.dataset.title;
  mediaContent.replaceChildren(image);
  if (animate && !motion.matches && typeof image.animate === 'function') {
    image.animate([{ clipPath: 'inset(0 60% 0 0)', opacity: .5 }, { clipPath: 'inset(0)', opacity: 1 }],
      { duration: 380, easing: 'cubic-bezier(.2,.72,.22,1)' });
  }
}

if (typeof mediaDialog.showModal === 'function') {
  photoLinks.forEach((link, index) => {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialogNav.hidden = false;
      showPhoto(index);
      mediaDialog.showModal();
      syncHero();
    });
  });
  document.querySelectorAll('[data-film]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialogNav.hidden = true;
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.poster = link.dataset.poster;
      video.src = link.href;
      video.setAttribute('aria-label', link.dataset.title);
      mediaTitle.textContent = link.dataset.title;
      mediaContent.replaceChildren(video);
      mediaDialog.showModal();
      syncHero();
      void video.play().catch(() => {});
    });
  });
  mediaDialog.querySelector('.dialog-close').addEventListener('click', () => mediaDialog.close());
  mediaDialog.addEventListener('click', (event) => {
    if (event.target === mediaDialog) mediaDialog.close();
  });
  mediaDialog.addEventListener('close', () => {
    mediaContent.querySelector('video')?.pause();
    mediaContent.replaceChildren();
    opener?.focus({ preventScroll: true });
    syncHero();
  });
  dialogNav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-step]');
    if (button) showPhoto(activePhoto + Number(button.dataset.step), true);
  });
  mediaDialog.addEventListener('keydown', (event) => {
    if (dialogNav.hidden || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showPhoto(activePhoto + (event.key === 'ArrowLeft' ? -1 : 1), true);
  });
}
