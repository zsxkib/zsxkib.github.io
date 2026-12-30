'use strict';

const names = new Map([
  ['CDFv2', 'Celeb-DF v2'], ['DF', 'DeepFakes'], ['F2F', 'Face2Face'],
  ['NT', 'NeuralTextures'], ['FSHFT', 'FaceShifter'], ['FS', 'FaceSwap']
]);
const slider = document.querySelector('#tolerance');
const exclude = document.querySelector('#exclude');
const buttons = document.querySelectorAll('[data-gap]');
const fmt = units => (units / 1000).toFixed(3);

async function start() {
  const response = await fetch('comparisons.csv');
  if (!response.ok) throw new Error('Comparison table unavailable');
  // compare.py emits a fixed table using simple names without commas or quotes.
  const [header, ...lines] = (await response.text()).trim().split(/\r?\n/);
  const columns = header.split(',');
  const gaps = new Map();
  for (const line of lines) {
    const row = line.split(',');
    const margin = row[columns.indexOf('required_margin')];
    if (!/^0\.\d{3}$/.test(margin)) throw new Error('Invalid margin');
    gaps.set(row.slice(0, 3).join('/'), Number(margin.slice(2)));
  }
  const cells = [];
  for (const [code, name] of names) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = name;
    tr.append(th);
    for (const unit of ['video', 'image']) {
      const td = document.createElement('td');
      const key = code + '/' + unit;
      const both = [gaps.get('all/' + key), gaps.get('different_labels/' + key)];
      if (!both.every(Number.isInteger)) throw new Error('Missing comparison');
      cells.push({td, both});
      tr.append(td);
    }
    document.querySelector('#results').append(tr);
  }
  function update() {
    const tolerance = slider.valueAsNumber;
    slider.setAttribute('aria-valuetext', fmt(tolerance) + ' AUC');
    document.querySelector('#value').value = fmt(tolerance);
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.gap === slider.value));
    }
    let count = 0;
    for (const {td, both} of cells) {
      const gap = both[Number(exclude.checked)];
      const changed = gap > tolerance;
      if (changed) count++;
      td.textContent = (changed ? '× ' : '✓ ') + fmt(gap);
      td.setAttribute('aria-label', fmt(gap) + (changed ? ', different choices' : ', shared choice'));
      td.classList.toggle('changed', changed);
    }
    document.querySelector('#summary').textContent =
      count + ' of 12 comparisons require different choices at this margin.';
  }
  slider.addEventListener('input', update);
  exclude.addEventListener('change', update);
  for (const button of buttons) button.addEventListener('click', () => {
    slider.value = button.dataset.gap;
    update();
  });
  update();
  document.querySelector('#interactive').hidden = false;
  document.querySelector('#fallback').hidden = true;
}
start().catch(() => {
  document.querySelector('#fallback').prepend('Interactive controls unavailable. ');
});
