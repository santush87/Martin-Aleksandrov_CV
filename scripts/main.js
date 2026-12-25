const theme = document.querySelector('#theme');
const systemDark = matchMedia('(prefers-color-scheme: dark)');

function syncTheme() {
  const preference = document.documentElement.dataset.theme;
  const dark = preference ? preference === 'dark' : systemDark.matches;
  theme.setAttribute('aria-pressed', String(dark));
}

syncTheme();
theme.hidden = false;
systemDark.addEventListener('change', syncTheme);
theme.addEventListener('click', () => {
  const choice = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  document.documentElement.dataset.theme = choice;
  syncTheme();
  try {
    localStorage.setItem('cv-theme', choice);
  } catch { /* The toggle still works for this page. */ }
});

const header = document.querySelector('header');
const menu = document.querySelector('#menu-toggle');
const nav = document.querySelector('#navigation');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
menu.hidden = false;

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
// Keep native fragment navigation, including focus and browser history.
nav.addEventListener('click', closeMenu);
function dismissOutside(event) {
  if (menu.getAttribute('aria-expanded') === 'true'
      && !menu.contains(event.target) && !nav.contains(event.target)) closeMenu();
}
document.addEventListener('focusin', dismissOutside);
document.addEventListener('pointerdown', dismissOutside);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
matchMedia('(max-width: 960px)').addEventListener('change', closeMenu);
window.addEventListener('hashchange', closeMenu);

// Read the five section positions at most once per frame. Expanding a disclosure
// can change the current section without a scroll event.
let pending = false;
let current;
function updateNavigation() {
  pending = false;
  const height = header.offsetHeight;
  const threshold = height + (innerHeight - height) * 0.2;
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  const index = atBottom ? links.length - 1
    : sections.findLastIndex(section => section.getBoundingClientRect().top <= threshold);

  header.classList.toggle('scrolled', scrollY > 0);
  if (current !== links[index]) {
    current?.removeAttribute('aria-current');
    current = links[index];
    current?.setAttribute('aria-current', 'location');
  }
}

function scheduleNavigation() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(updateNavigation);
}

const sizes = new ResizeObserver(() => {
  if (header.offsetHeight) {
    document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  }
  scheduleNavigation();
});
sizes.observe(header);
sizes.observe(document.body);
window.addEventListener('scroll', scheduleNavigation, { passive: true });
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('pageshow', scheduleNavigation);

const radius = document.querySelector('.example fieldset');
function showExpected() {
  const count = radius.querySelector(':checked').value;
  radius.querySelector('output').value = `Expected ${count} station${count === '1' ? '' : 's'}`;
}
showExpected();
radius.hidden = false;
radius.addEventListener('change', showExpected);

// Print all roles and restore the visitor's choices when the dialog closes.
let collapsed = [];
window.addEventListener('beforeprint', () => {
  collapsed = [...document.querySelectorAll('.timeline details:not([open])')];
  collapsed.forEach(entry => { entry.open = true; });
});
window.addEventListener('afterprint', () => {
  collapsed.forEach(entry => { entry.open = false; });
});
