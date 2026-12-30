'use strict';

const form = document.querySelector('#settings');
const detector = form.elements.detector;
const rows = [...document.querySelectorAll('tbody tr')];
const still = document.querySelector('#still');
const pdf = 'https://project-archive.inf.ed.ac.uk/ug4/20223047/ug4_proj.pdf#page=';

function setLink(link, result) {
  link.href = pdf + result.pdf_page;
  link.textContent = '#' + result.experiment;
  link.setAttribute('aria-label', 'Experiment ' + result.experiment + ', thesis PDF page ' + result.pdf_page);
}

function plot(data) {
  const frame = form.elements.frame.value;
  const unit = form.elements.unit.value;
  const group = data.filter(r => [r.model, r.training_set, r.training_frames].join(',') === detector.value);
  const videoTests = group.filter(r => r.test_frames === frame && r.evaluation === unit);
  const description = detector.selectedOptions[0].dataset.label;

  for (const row of rows) {
    const result = videoTests.find(r => r.test_set === row.dataset.test);
    row.querySelector('.track').style.setProperty('--point', ((Number(result.auc) - 0.5) * 200) + '%');
    row.querySelector('.score').textContent = result.auc;
    setLink(row.querySelector('a'), result);
  }
  const imageTest = group.find(r => r.test_set === 'DFDB');
  still.querySelector('span').textContent = imageTest.auc + ' AUC';
  setLink(still.querySelector('a'), imageTest);
  const sampling = frame === 'random' ? 'random' : 'averaged';
  document.querySelector('#status').textContent =
    description + ' · ' + sampling + ' test frames · ' + unit + ' scores';
}

async function loadResults() {
  const response = await fetch('table-8-1.csv');
  if (!response.ok) throw new Error('Table unavailable');
  // The thesis export uses only simple identifiers and numeric fields.
  const [header, ...lines] = (await response.text()).trim().split(/\r?\n/);
  const columns = header.split(',');
  const data = lines.map(line => {
    const values = line.split(',');
    return Object.fromEntries(columns.map((name, i) => [name, values[i]]));
  });
  if (data.length !== 225) throw new Error('Incomplete results');
  const update = () => plot(data);
  update();
  form.addEventListener('change', update);
  form.addEventListener('reset', () => requestAnimationFrame(update));
  form.hidden = false;
}

loadResults().catch(() => {
  document.querySelector('#status').append(' · Showing the opening example only. The full table is linked below.');
});
