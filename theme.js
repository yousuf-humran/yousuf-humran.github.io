// runs before the page paints so the theme doesn't flash. light is the default.
let theme = 'light';

try {
  if (localStorage.getItem('theme') === 'dark') theme = 'dark';
} catch (e) {}

document.documentElement.dataset.theme = theme;
