const root = document.documentElement;

function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function update() {
    const dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    themeColor.setAttribute('content', dark ? '#000000' : '#F5F5F7');
  }

  toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch (e) {}
    update();
  });

  update();
}

function initMenu() {
  const button = document.getElementById('menu-toggle');
  const panel = document.getElementById('nav-panel');

  function setOpen(open) {
    panel.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  button.addEventListener('click', () => {
    setOpen(!panel.classList.contains('open'));
  });

  panel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('open')) {
      setOpen(false);
      button.focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (panel.contains(e.target) || button.contains(e.target)) return;
    setOpen(false);
  });
}

function initActiveLink() {
  const sections = document.querySelectorAll('main section');
  const links = document.querySelectorAll('.nav-links a, .nav-panel a');

  function setActive(id) {
    links.forEach((link) => {
      if (link.getAttribute('href') === '#' + id) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function check() {
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
      setActive('contact');
      return;
    }

    let current = sections[0].id;
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.4) {
        current = section.id;
      }
    });
    setActive(current);
  }

  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
  check();
}

let revealObserver = null;

function initReveal() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduceMotion) return;

  const items = document.querySelectorAll('.section-label, .stack, .project, .contact, #about > *');
  items.forEach((el) => el.classList.add('reveal'));
  root.classList.add('js-reveal');

  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  items.forEach((el) => revealObserver.observe(el));
}

function initAbout() {
  const button = document.getElementById('about-toggle');
  const text = document.getElementById('about-text');

  button.addEventListener('click', () => {
    const open = text.classList.toggle('open');
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Show less' : 'More about me';
  });
}

const CONTACT_FORM = {
  url: 'https://docs.google.com/forms/d/e/1FAIpQLScLc-sgeXe_g8pvDDw-w-AY5dyVFqKci-uugnkCqPCtZfQsKw/formResponse',
  fields: {
    name: 'entry.2005620554',
    email: 'entry.1045781291',
    message: 'entry.839337160'
  }
};

function sendToGoogleForm(answers) {
  return new Promise((resolve, reject) => {
    let frame = document.getElementById('form-target');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.id = 'form-target';
      frame.name = 'form-target';
      frame.title = 'Form submission';
      frame.hidden = true;
      frame.setAttribute('sandbox', '');
      document.body.appendChild(frame);
    }

    const post = document.createElement('form');
    post.method = 'POST';
    post.action = CONTACT_FORM.url;
    post.target = frame.name;
    post.hidden = true;

    for (const key in answers) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = answers[key];
      post.appendChild(input);
    }
    document.body.appendChild(post);

    const timer = setTimeout(() => done(false), 15000);

    function done(ok) {
      clearTimeout(timer);
      frame.removeEventListener('load', onLoad);
      post.remove();
      if (ok) resolve();
      else reject(new Error('no response from google'));
    }
    function onLoad() { done(true); }

    frame.addEventListener('load', onLoad);
    post.submit();
  });
}

function initContact() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const status = document.getElementById('cf-status');
  const button = document.getElementById('cf-submit');
  const buttonText = button.textContent;
  const name = form.elements.namedItem('name');
  const email = form.elements.namedItem('email');
  const message = form.elements.namedItem('message');
  const trap = form.elements.namedItem('hp_field');

  function say(text, type) {
    status.textContent = text;
    status.dataset.state = type || '';
  }

  [name, email, message].forEach((field) => {
    field.addEventListener('input', () => {
      field.removeAttribute('aria-invalid');
      say('');
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (trap.value) {
      form.reset();
      say('Thanks! Your message has been sent.', 'success');
      return;
    }

    const answers = {
      name: name.value.trim(),
      email: email.value.trim(),
      message: message.value.trim()
    };

    const emailLooksOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email);
    const problems = [];
    if (!answers.name) problems.push(name);
    if (!emailLooksOk) problems.push(email);
    if (!answers.message) problems.push(message);

    [name, email, message].forEach((field) => field.removeAttribute('aria-invalid'));
    if (problems.length) {
      problems.forEach((field) => field.setAttribute('aria-invalid', 'true'));
      problems[0].focus();
      say('Please fill in your name, a valid email and a message.', 'error');
      return;
    }

    if (!navigator.onLine) {
      say('You appear to be offline. Please reconnect and try again.', 'error');
      return;
    }

    button.disabled = true;
    button.textContent = 'Sending…';
    say('');

    try {
      await sendToGoogleForm({
        [CONTACT_FORM.fields.name]: answers.name,
        [CONTACT_FORM.fields.email]: answers.email,
        [CONTACT_FORM.fields.message]: answers.message
      });
      form.reset();
      say('Thanks! Your message has been sent.', 'success');
    } catch (err) {
      say('Something went wrong. Please try again or email me directly.', 'error');
    }

    button.disabled = false;
    button.textContent = buttonText;
  });
}

const GITHUB_USER = 'yousuf-humran';
const PROJECT_COUNT = 5;
const SVG_NS = 'http://www.w3.org/2000/svg';

const ICONS = {
  folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  arrow: ['M7 17 17 7', 'M8 7h9v9'],
  star: ['m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z']
};

function makeIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  ICONS[name].forEach((d) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });
  return svg;
}

function langClass(language) {
  const slug = language.toLowerCase().replace(/\+\+/g, 'pp').replace(/#/g, 'sharp').replace(/[^a-z0-9]+/g, '-');
  return 'lang-' + slug;
}

const FALLBACK_INFO = {
  'delivery-management-system': 'A Java desktop app for managing parcel deliveries. You can create shipments, track them and view courier details.',
  'array-operations-cpp': 'A menu-driven C++ program for basic array operations: insert, delete, search and display.'
};

function prettyName(name) {
  return name.replace(/[-_]+/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

async function getTopRepos() {
  try {
    const { time, repos } = JSON.parse(sessionStorage.getItem('top-repos-v4'));
    if (Date.now() - time < 10 * 60 * 1000) return repos;
  } catch (e) {}

  const query = encodeURIComponent('user:' + GITHUB_USER + ' fork:false');
  const url = `https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=100`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('GitHub said ' + res.status);
  const data = await res.json();

  const repos = data.items
    .filter((r) => {
      const name = r.name.toLowerCase();
      return name !== GITHUB_USER + '.github.io' && name !== GITHUB_USER;
    })
    .map((r) => ({
      name: r.name,
      description: r.description || FALLBACK_INFO[r.name],
      language: r.language,
      stars: r.stargazers_count,
      pushed: r.pushed_at,
      url: r.html_url
    }))
    .sort((a, b) => b.stars - a.stars || new Date(b.pushed) - new Date(a.pushed))
    .slice(0, PROJECT_COUNT);

  try {
    sessionStorage.setItem('top-repos-v4', JSON.stringify({ time: Date.now(), repos }));
  } catch (e) {}
  return repos;
}

function makeProjectCard(repo) {
  const card = document.createElement('article');
  card.className = 'project';

  const title = document.createElement('h3');
  const link = document.createElement('a');
  link.className = 'project-link';
  link.href = repo.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = prettyName(repo.name);
  title.appendChild(link);

  const description = document.createElement('p');
  description.textContent = repo.description || 'No description provided.';

  const tags = document.createElement('ul');
  tags.className = 'tags';

  if (repo.language) {
    const li = document.createElement('li');
    const dot = document.createElement('span');
    dot.className = 'lang-dot ' + langClass(repo.language);
    li.append(dot, repo.language);
    tags.appendChild(li);
  }

  if (repo.stars > 0) {
    const li = document.createElement('li');
    li.appendChild(makeIcon('star'));
    li.append(String(repo.stars));
    li.title = repo.stars === 1 ? '1 star' : repo.stars + ' stars';
    tags.appendChild(li);
  }

  const arrow = document.createElement('span');
  arrow.className = 'project-arrow';
  arrow.appendChild(makeIcon('arrow'));

  card.append(title, description);
  if (tags.children.length) card.appendChild(tags);
  card.appendChild(arrow);
  return card;
}

async function initProjects() {
  const list = document.getElementById('projects-list');
  if (!list) return;

  try {
    const repos = await getTopRepos();
    const cards = repos
      .filter((repo) => repo.url.startsWith('https://github.com/'))
      .map(makeProjectCard);
    if (!cards.length) return;

    list.replaceChildren(...cards);

    if (revealObserver) {
      cards.forEach((card) => {
        card.classList.add('reveal');
        revealObserver.observe(card);
      });
    }
  } catch (e) {}
}

initTheme();
initMenu();
initActiveLink();
initReveal();
initAbout();
initContact();
initProjects();

function initFun() {
  const name = document.querySelector('.greet em');
  const original = name.textContent;
  const glyphs = '01<>{}[]/=+*#';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer = null;

  name.addEventListener('click', () => {
    if (timer || calm.matches) return;
    let step = 0;

    timer = setInterval(() => {
      step += 1;
      const solved = Math.floor(step / 3);
      name.textContent = [...original]
        .map((char, i) => (i < solved ? char : glyphs[Math.floor(Math.random() * glyphs.length)]))
        .join('');

      if (solved >= original.length) {
        clearInterval(timer);
        timer = null;
      }
    }, 45);
  });

  console.log(
    '%cHey, fellow dev. 👋%c\nYou opened the console, so we should probably talk:\nhttps://github.com/yousuf-humran',
    'font-size: 16px; font-weight: bold; color: #2997FF;',
    ''
  );
}

initFun();

function initExtras() {
  const footer = document.querySelector('footer p');
  const lines = [
    footer.textContent,
    'It works on my machine.',
    'git commit -m "final fix, for real this time"',
    '// TODO: sleep',
    'Verdict: Accepted on the 7th try.',
    '99 little bugs in the code...'
  ];
  let line = 0;

  footer.addEventListener('click', () => {
    line = (line + 1) % lines.length;
    footer.textContent = lines[line];
  });

  const code = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let pressed = [];

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    pressed = [...pressed, e.key.toLowerCase()].slice(-code.length);
    if (pressed.join() !== code.join()) return;

    document.getElementById('stack').scrollIntoView();
    root.classList.add('party');
    setTimeout(() => root.classList.remove('party'), 2500);
  });

  window.yousuf = {
    help: () => 'Try yousuf.stack(), yousuf.contact() or yousuf.theme()',
    stack: () => [...document.querySelectorAll('.stack-item')].map((item) => item.textContent.trim()).join(', '),
    contact: () => document.querySelector('.contact-mail').textContent.trim(),
    theme: () => {
      document.getElementById('theme-toggle').click();
      return 'Switched to ' + root.dataset.theme + ' mode';
    }
  };

  console.log('Type yousuf.help() to explore.');
}

initExtras();
