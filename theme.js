let theme = 'dark';

try {
  if (localStorage.getItem('theme') === 'light') theme = 'light';
} catch (e) {}

document.documentElement.dataset.theme = theme;

if (window.top !== window.self) {
  document.documentElement.hidden = true;
}
