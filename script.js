const root = document.documentElement;

// theme toggle (the starting theme is set in theme.js)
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

// mobile menu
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

  // close when a link is clicked
  panel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  // close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('open')) {
      setOpen(false);
      button.focus();
    }
  });

  // close when clicking outside
  document.addEventListener('click', (e) => {
    if (panel.contains(e.target) || button.contains(e.target)) return;
    setOpen(false);
  });
}

// highlight the nav link of the section you're currently on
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
    // the contact section is short, so just treat the bottom of the page as "contact"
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

// fade things in as you scroll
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

// "more about me" toggle
function initAbout() {
  const button = document.getElementById('about-toggle');
  const text = document.getElementById('about-text');

  button.addEventListener('click', () => {
    const open = text.classList.toggle('open');
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Show less' : 'More about me';
  });
}

// contact form (google forms)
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
  const { name, email, message, hp_field } = form.elements;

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

    if (hp_field.value) {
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

// projects (github api)
const GITHUB_USER = 'yousuf-humran';
const PROJECT_COUNT = 5;

async function getTopRepos() {
  const saved = sessionStorage.getItem('top-repos');
  if (saved) {
    const { time, repos } = JSON.parse(saved);
    if (Date.now() - time < 10 * 60 * 1000) return repos;
  }

  const query = encodeURIComponent('user:' + GITHUB_USER);
  const url = `https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=${PROJECT_COUNT}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('GitHub said ' + res.status);
  const data = await res.json();

  const repos = data.items.map((r) => ({
    name: r.name,
    description: r.description,
    language: r.language,
    stars: r.stargazers_count,
    url: r.html_url
  }));

  sessionStorage.setItem('top-repos', JSON.stringify({ time: Date.now(), repos }));
  return repos;
}

function makeProjectCard(repo, arrow) {
  const card = document.createElement('article');
  card.className = 'project';

  const title = document.createElement('h3');
  title.textContent = repo.name;

  const description = document.createElement('p');
  description.textContent = repo.description || 'No description provided.';

  const tags = document.createElement('ul');
  tags.className = 'tags';
  const stars = repo.stars === 1 ? '1 star' : repo.stars + ' stars';
  [repo.language, stars].filter(Boolean).forEach((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    tags.appendChild(li);
  });

  const link = document.createElement('a');
  link.className = 'project-link';
  link.href = repo.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'View code for ' + repo.name);
  link.append('View code ');
  if (arrow) link.appendChild(arrow.cloneNode(true));

  card.append(title, description, tags, link);
  return card;
}

async function initProjects() {
  const list = document.getElementById('projects-list');
  if (!list) return;

  const arrow = list.querySelector('.project-link svg');

  try {
    const repos = await getTopRepos();
    const cards = repos
      .filter((repo) => repo.url.startsWith('https://github.com/'))
      .map((repo) => makeProjectCard(repo, arrow));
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
