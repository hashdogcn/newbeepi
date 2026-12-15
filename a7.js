'use strict';

const find = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const menu = find('.menu');
const nav = find('#nav');
const links = all('#nav a');
const sections = links.map(link => find(link.hash));

function toggleNav(open) {
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? '收起导航' : '打开导航');
  nav.classList.toggle('open', open);
}

menu.addEventListener('click', () => toggleNav(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleNav(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleNav(false);
    menu.focus();
  }
});
function trackSection() {
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const index = atEnd ? sections.length - 1 : sections.findLastIndex(section =>
    section.getBoundingClientRect().top <= find('.header').offsetHeight + 50);
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', trackSection, {passive: true});
window.addEventListener('resize', trackSection);
trackSection();

// Show one system description at a time.
const systems = all('[data-system]');
const systemDetail = find('#system-detail');
function selectSystem(button) {
  systems.forEach(item => item.setAttribute('aria-expanded', item === button));
  systemDetail.hidden = !button;
  systemDetail.replaceChildren();
  if (button) {
    const template = document.getElementById(button.dataset.system);
    systemDetail.append(template.content.cloneNode(true));
  }
  trackSection();
}
systems.forEach(button => button.addEventListener('click', () => {
  selectSystem(button.getAttribute('aria-expanded') === 'true' ? null : button);
}));
function explore() {
  if (systemDetail.hidden) selectSystem(systems[0]);
}
all('a[href="#systems"]').forEach(link => link.addEventListener('click', explore));
if (location.hash === '#systems') explore();

const features = all('.feature-list details');
const inspections = all('.inspection');
const markers = all('.inspection [data-feature]');
function showFeature() {
  const feature = features.find(item => item.open)?.dataset.feature;
  const marker = markers.find(item => item.dataset.feature === feature);
  const view = marker?.closest('.inspection') || inspections[0];
  inspections.forEach(item => item.hidden = item !== view);
  markers.forEach(item => item.classList.toggle('show', item === marker));
}
features.forEach(item => item.addEventListener('toggle', showFeature));
find('.enlarge').addEventListener('click', () => find('.inspection:not([hidden])').click());
showFeature();

// The gallery and hardware details share the same full-size photos.
const shots = all('.shot');
const dots = all('.pager button');
const photos = shots.map((shot, index) => ({
  src: find('img', shot).getAttribute('src'),
  label: dots[index].getAttribute('aria-label'),
  square: !!find('.board-view', shot)
}));
const wrapIndex = index => (index + photos.length) % photos.length;
const zoom = find('#zoom');
const zoomFrame = find('.zoom-frame', zoom);
// Reuse the slot outline so it stays aligned in both views.
const tfMarker = find('.inspection [data-feature="tf"]');
const tfPhoto = Number(tfMarker.closest('.inspection').dataset.photo);
const zoomMarker = tfMarker.cloneNode(true);
zoomMarker.classList.add('show');
zoomFrame.append(zoomMarker);
let current = 0;
let zoomIndex = 0;

function selectPhoto(index) {
  current = wrapIndex(index);
  shots.forEach((item, i) => {
    item.classList.toggle('current', i === current);
    item.inert = i !== current;
    if (i === current) dots[i].setAttribute('aria-current', 'true');
    else dots[i].removeAttribute('aria-current');
  });
  find('#position').textContent = (current + 1) + ' / ' + photos.length + ' ' + photos[current].label;
}

function showLarge(index) {
  zoomIndex = wrapIndex(index);
  const {src, label, square} = photos[zoomIndex];
  zoomFrame.classList.toggle('square', square);
  zoomMarker.hidden = zoomIndex !== tfPhoto;
  const image = find('img', zoom);
  image.src = src;
  image.alt = label;
  find('.zoom-controls span').textContent = label;
  if (!zoom.open) zoom.showModal();
}

function bindGallery(root, move) {
  find('.prev', root).addEventListener('click', () => move(-1));
  find('.next', root).addEventListener('click', () => move(1));
  root.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
    if (event.target.closest('.shot')) shots[current].focus({preventScroll: true});
  });

  let start;
  root.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  root.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      if (event.cancelable) event.preventDefault();
      move(dx < 0 ? 1 : -1);
    }
  }, {passive: false});
}
dots.forEach((dot, index) => dot.addEventListener('click', () => selectPhoto(index)));
all('[data-photo]').forEach(button => button.addEventListener('click', () => showLarge(Number(button.dataset.photo))));
bindGallery(find('.gallery'), step => selectPhoto(current + step));
bindGallery(zoom, step => showLarge(zoomIndex + step));

const demo = find('#demo');
const video = find('video', demo);
const info = find('#info');
function showContact() {
  const content = find('#info-content');
  content.replaceChildren(find('#contact').content.cloneNode(true));
  const copy = find('#copy', info);
  copy.addEventListener('click', async () => {
    const address = find('.mail a', info);
    try {
      await navigator.clipboard.writeText(address.textContent);
      copy.textContent = '已复制';
    } catch {
      const selection = getSelection();
      selection.selectAllChildren(address);
      copy.textContent = '请手动复制';
    }
  });
  info.showModal();
}
all('[data-open]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.open === 'contact') showContact();
  else {
    demo.showModal();
    video.play().catch(() => { /* Native controls remain available. */ });
  }
}));
demo.addEventListener('close', () => {
  video.pause();
  video.currentTime = 0;
});
all('dialog').forEach(dialog => {
  find('.close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
      dialog.close();
  });
});
function legacyContact() {
  if (location.hash === '#contact' && !info.open) showContact();
}
window.addEventListener('hashchange', legacyContact);
legacyContact();
