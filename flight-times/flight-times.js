(() => {
  const byId = id => document.getElementById(id);
  const {flights, data, prompts, base, answers: replies, changed} = JSON.parse(byId('flight-data').textContent);
  const main = 'autumn-helsinki-2';
  const solution = byId('solution');
  const controls = byId('cut');
  const menu = byId('example');
  const board = byId('scores');
  const buttons = byId('question');
  const format = n => Math.floor(n / 60) + 'h ' + String(n % 60).padStart(2, '0') + 'm';
  const make = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  function appendReply(el, index) {
    // Only interpret bold emphasis. Keep all response content as plain text.
    replies[index-1].split(/\*\*([\s\S]+?)\*\*/).forEach((text, i) => {
      el.append(i % 2 ? make('strong',text) : document.createTextNode(text));
    });
    const source = make('a', 'Source reply ' + index + ' ↗');
    source.href = base + index;
    source.className = 'original';
    el.append(source);
  }
  for (const button of buttons.children) {
    button.addEventListener('click', () => {
      const chosen = Number(button.value);
      const correct = flights[main][2];
      const all = Object.values(data).flatMap(v => Object.values(v).flat());
      const same = all.filter(([flight, , , answer]) => flight === main && answer === chosen).length;
      const count = same === 1 ? 'One reply gave that time.' : same + ' replies gave that time.';
      const difference = Math.abs(chosen - correct) / 60;
      const lead = chosen === correct ? 'Exactly right.' :
        difference + (difference === 1 ? ' hour' : ' hours') + (chosen > correct ? ' too long.' : ' too short.');
      for (const b of buttons.children) {
        b.setAttribute('aria-pressed', String(b === button));
        b.classList.toggle('correct', Number(b.value) === correct);
      }
      solution.open = true;
      byId('verdict').textContent = lead + ' ' + count + ' The flight took ' + format(correct) + '.';
    });
  }
  let model = 'GPT-6 Luna', effort = 'low';
  const matches = ([key, spelling]) =>
    (!byId('season').value || key.startsWith(byId('season').value + '-')) &&
    (!byId('origin').value || flights[key][0] === byId('origin').value) &&
    (!byId('wording').value || spelling === byId('wording').value);
  const current = () => data[model][effort].filter(matches);
  function renderTrial() {
    const key = menu.value;
    const holder = byId('trial');
    holder.replaceChildren();
    const result = flights[key];
    const timing = make('p', 'In UTC, ' + result[3] + ' → ' + result[4] + '.');
    timing.append(make('b',' Elapsed time was ' + format(result[2]) + '.'));
    holder.append(timing);
    const subset = current().filter(([flight]) => flight === key);
    for (const spelling of new Set(subset.map(row => row[1]))) {
      const prompt = make('blockquote', prompts[key + '-' + spelling]);
      const answers = make('div', '');
      answers.className = 'answers';
      for (const [, variant, repeat, minutes, index] of subset) {
        if (variant !== spelling) continue;
        const detail = make('details', '');
        const label = make('summary', 'Try ' + repeat + ' · ' + format(minutes) + (minutes === result[2] ? ' · right' : ' · missed'));
        label.className = minutes === result[2] ? 'hit' : 'miss';
        const full = make('p', '');
        appendReply(full, index);
        detail.append(label,full);
        answers.append(detail);
      }
      holder.append(prompt, answers);
    }
  }
  function details() {
    const keys = [...new Set(current().map(row => row[0]))];
    const selected = menu.value || main;
    menu.replaceChildren();
    for (const key of keys) {
      const [start] = flights[key];
      const date = prompts[key + '-clean'].match(/ on (.+?) and land/)[1];
      const time = prompts[key + '-clean'].split(' at ')[1].split(' on ')[0];
      const [day, month, year] = date.split(' ');
      const [, hour, minute, suffix] = time.match(/(\d+):(\d+) ([ap])/);
      const short = String(Number(hour) % 12 + (suffix === 'p' ? 12 : 0)).padStart(2, '0') + ':' + minute;
      const route = start === 'Helsinki' ? 'HEL → EDI' : 'EDI → HEL';
      menu.add(new Option(route + ' · ' + day + ' ' + month.slice(0,3) + ' ' + year + ' · ' + short, key));
    }
    if (keys.includes(selected)) menu.value = selected;
    byId('selection').textContent = model + ' · ' + effort + ' effort';
    renderTrial();
  }
  function selectStatus() {
    for (const btn of board.querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.name === model && btn.dataset.effort === effort));
    }
  }
  function renderScores() {
    const size = current().length;
    byId('total').textContent = 'Each score is out of ' + size + '. Select one to inspect the answers. A dash means untested.';
    for (const row of board.rows) {
      const name = row.cells[0].textContent;
      ['low','medium','high'].forEach((level, i) => {
        if (!data[name][level]) return;
        const trials = data[name][level].filter(matches);
        const count = trials.filter(([flight, , , answer]) => answer === flights[flight][2]).length;
        const btn = make('button',String(count));
        btn.dataset.name = name;
        btn.dataset.effort = level;
        btn.style.setProperty('--fill', count / size * 100 + '%');
        btn.setAttribute('aria-label', name + ', ' + level + ' effort, ' + count + ' out of ' + size + '. Inspect trials');
        btn.addEventListener('click', () => {
          model = name;
          effort = level;
          selectStatus();
          details();
          byId('selection').focus({preventScroll:true});
          byId('replay').scrollIntoView({block:'start'});
        });
        row.cells[i+1].replaceChildren(btn);
      });
    }
    selectStatus();
    details();
  }
  // Hold the model output fixed and vary only the duration extraction rule.
  const chooser = byId('changed');
  const switches = [...document.querySelectorAll('.switch button')];
  const records = new Map();
  for (const [name, group] of Object.entries(data)) {
    for (const [level,runs] of Object.entries(group)) {
      for (const [key,spelling,repeat,first,index] of runs) {
        if (!Object.hasOwn(changed,index)) continue;
        records.set(index, {name,level,first,last:changed[index],correct:flights[key][2],
          prompt:prompts[key + '-' + spelling]});
      }
    }
  }
  for (const index of [...records.keys()].sort((a,b) => a-b)) {
    const {name,level} = records.get(index);
    chooser.add(new Option('#' + index + ' · ' + name + ' · ' + level, index));
  }
  chooser.value = '97';
  let lastRule = false;
  function gradeExample() {
    const index = Number(chooser.value);
    const row = records.get(index);
    const score = lastRule ? row.last : row.first;
    const result = byId('marked');
    switches.forEach((b,i) => b.setAttribute('aria-pressed',String(i === Number(lastRule))));
    const count = lastRule ? '1,775' : '1,784';
    byId('extraction').textContent = count + ' correct out of 1,944 across the full test';
    byId('changed-prompt').textContent = row.prompt;
    const response = byId('response');
    response.replaceChildren();
    appendReply(response, index);
    result.textContent = 'Scored ' + format(score) + ' · ' +
      (score === row.correct ? 'Correct' : 'Incorrect. Flight time was ' + format(row.correct) + '.');
    result.className = score === row.correct ? 'hit' : 'miss';
  }
  switches.forEach((b,i) => b.addEventListener('click', () => {
    lastRule = Boolean(i);
    gradeExample();
  }));
  chooser.addEventListener('change',gradeExample);
  gradeExample();
  byId('examples').hidden = false;
  controls.addEventListener('change',renderScores);
  controls.addEventListener('reset',event => {
    event.preventDefault();
    for (const select of controls.querySelectorAll('select')) select.selectedIndex = 0;
    model = 'GPT-6 Luna';
    effort = 'low';
    menu.replaceChildren();
    renderScores();
  });
  menu.addEventListener('change',renderTrial);
  renderScores();
  for (const element of [controls,buttons,byId('replay')]) element.hidden = false;
})();
