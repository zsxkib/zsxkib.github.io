(() => {
  const form = document.getElementById('tools');
  const list = document.getElementById('work');
  const topics = Array.from(form.querySelectorAll('.topics button'));
  const search = form.querySelector('#query');
  const extended = document.getElementById('extended');
  const order = form.querySelector('#order');
  const count = form.querySelector('output');
  const clear = form.querySelector('[type=reset]');
  const normal = value => value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '');
  const more = document.getElementById('open-source').parentElement;
  const groups = [list, more.querySelector('.entries')].map(parent => ({
    parent, items: Array.from(parent.children, (el, index) => ({
      el, index,
      title: el.querySelector('h3, :scope > span').textContent,
      text: normal([el.id, el.dataset.topics, el.dataset.date, el.textContent].join(' ')),
      topics: el.dataset.topics.split(' '),
      date: el.dataset.date
    }))
  }));
  const items = groups.flatMap(group => group.items);
  const sorts = {
    featured: (a, b) => a.index - b.index,
    old: (a, b) => a.date.localeCompare(b.date),
    new: (a, b) => b.date.localeCompare(a.date),
    title: (a, b) => a.title.localeCompare(b.title, 'en')
  };
  let category = 'all';
  let sorted;
  function update() {
    for (const button of topics) {
      button.setAttribute('aria-pressed', String(button.value === category));
    }
    if (sorted !== order.value) {
      sorted = order.value;
      for (const group of groups) {
        const ordered = group.items.slice().sort(sorts[sorted]);
        group.parent.replaceChildren(...ordered.map(item => item.el));
      }
    }
    const tokens = normal(search.value).trim().split(/\s+/);
    let visible = 0;
    for (const item of items) {
      item.el.hidden = (category !== 'all' && !item.topics.includes(category)) ||
        !tokens.every(token => item.text.includes(token));
      if (!item.el.hidden) visible++;
    }
    more.hidden = groups[1].items.every(item => item.el.hidden);
    count.textContent = visible
      ? 'Showing ' + visible + ' of ' + items.length + ' entries'
      : 'No matching projects.';
    if (extended) {
      extended.hidden = !search.value.trim();
      extended.href = '/archive/?' + new URLSearchParams({q:search.value.trim()});
    }
    clear.hidden = category === 'all' && !search.value && sorted === 'featured';
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', event => {
    event.preventDefault();
    search.value = '';
    category = 'all';
    order.value = 'featured';
    update();
    search.focus({preventScroll:true});
  });
  topics.forEach(button => button.addEventListener('click', () => {
    category = button.value;
    update();
  }));
  search.addEventListener('input', update);
  order.addEventListener('change', update);
  // A bio or external link can target a project that is currently filtered out.
  function reveal(id) {
    const hit = items.find(({el}) => '#' + el.id === id);
    if ((hit && hit.el.hidden) || (id === '#open-source' && more.hidden)) {
      search.value = '';
      category = 'all';
      update();
      (hit ? hit.el : more).scrollIntoView();
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) reveal(link.hash);
  });
  window.addEventListener('hashchange', () => reveal(location.hash));
  window.addEventListener('pageshow', () => {
    update();
    reveal(location.hash);
  });
  update();
  form.hidden = false;
})();
