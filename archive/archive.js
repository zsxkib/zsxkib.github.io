(() => {
  'use strict';
  const form = document.querySelector('#archive-tools');
  const term = document.querySelector('#term');
  const view = document.querySelector('#view');
  const million = document.querySelector('#million');
  const found = document.querySelector('#found');
  const normalise = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const groups = Array.from(document.querySelectorAll('#collections section'), section => ({
    section,
    rows: Array.from(section.querySelectorAll('li'), li => ({
      li,
      words: normalise([li.dataset.topic || '', ...Array.from(li.children, el => el.textContent)].join(' ')),
      large: li.dataset.large === '1'
    }))
  }));
  function draw() {
    const tokens = normalise(term.value).split(/\s+/);
    let total = 0;
    for (const {section, rows} of groups) {
      let matches = 0;
      for (const {li, words, large} of rows) {
        const chosen = view.value === 'all' || view.value === section.id || (view.value === 'million' && large);
        li.hidden = !(chosen && tokens.every(token => words.includes(token)));
        if (!li.hidden) matches++;
      }
      section.hidden = matches === 0;
      total += matches;
    }
    found.textContent = total === 0 ? 'No matches. Try another term or reset.' :
      total + (total === 1 ? ' entry' : ' entries');
    million.setAttribute('aria-pressed', String(view.value === 'million'));
  }
  function readURL() {
    const url = new URL(location.href);
    term.value = url.searchParams.get('q') || '';
    view.value = url.searchParams.get('view') || 'all';
    if (!view.value) view.value = 'all';
    draw();
  }
  function apply() {
    const url = new URL(location.href);
    url.hash = '';
    url.search = '';
    if (view.value !== 'all') url.searchParams.set('view', view.value);
    if (term.value.trim()) url.searchParams.set('q', term.value.trim());
    history.replaceState(null, '', url);
    draw();
  }
  term.addEventListener('input', apply);
  view.addEventListener('change', apply);
  million.addEventListener('click', () => {
    view.value = view.value === 'million' ? 'all' : 'million';
    term.value = '';
    apply();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    apply();
    term.blur();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    view.value = 'all';
    term.value = '';
    apply();
    term.focus();
  });
  for (const link of document.querySelectorAll('header a[href^="#"]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      term.value = '';
      view.value = 'all';
      apply();
    });
  }
  window.addEventListener('popstate', readURL);
  window.addEventListener('pageshow', readURL);
  form.hidden = false;
  readURL();
})();
