(() => {
  const id = key => document.getElementById(key);
  const slider = id('ratio');
  const buttons = [...id('shapes').children];
  // Python's round() resolves exact ties to an even number.
  function nearestBlock(value) {
    const units = value / 16;
    const lower = Math.floor(units);
    if (units - lower === 0.5 && lower % 2 === 0) return 16 * lower;
    return 16 * Math.round(units);
  }
  function oldSize(w,h) {
    if (w === h) return [480,480];
    if (Math.max(w,h) > 832) {
      const scale = 832 / Math.max(w,h);
      w *= scale; h *= scale;
    }
    if (Math.min(w,h) < 480) {
      const scale = 480 / Math.min(w,h);
      w *= scale; h *= scale;
    }
    return [w,h].map(side => Math.max(480,Math.min(832,nearestBlock(side))));
  }
  function newSize(w,h) {
    if (w === h) return [480,480];
    const ratio = w/h;
    if (ratio > 1) {
      w = Math.min(w,832);
      h = w / ratio;
    } else {
      h = Math.min(h,832);
      w = h * ratio;
    }
    if (Math.min(w,h) < 480) {
      const scale = 480 / Math.min(w,h);
      w *= scale; h *= scale;
    }
    return [w,h].map(side => Math.max(480,nearestBlock(side)));
  }
  function frame(stage,[w,h],[refW,refH]) {
    const view = id(stage + '-image');
    const source = view.querySelector('image');
    const scale = Math.max(refW/640,refH/354);
    const width = Math.trunc(640 * scale), height = Math.trunc(354 * scale);
    const x = Math.floor((width-refW)/2), y = Math.floor((height-refH)/2);
    // Use the actual output canvas as the clipping window. Fit the SVG element
    // to its own aspect ratio so the clipped parts never enter letterboxing.
    view.setAttribute('viewBox','0 0 ' + w + ' ' + h);
    view.setAttribute('width',w);
    view.setAttribute('height',h);
    view.style.aspectRatio = w + ' / ' + h;
    source.setAttribute('x',-x*w/refW);
    source.setAttribute('y',-y*h/refH);
    source.setAttribute('width',width*w/refW);
    source.setAttribute('height',height*h/refH);
    id(stage + '-size').textContent = w + ' × ' + h;
    const distortion = w/h * refH/refW;
    view.setAttribute('aria-label',(stage === 'before' ? 'Original' : 'Updated') + ' canvas, ' + w + ' by ' + h + '. ' +
      (Math.abs(distortion-1) < .005 ? 'Near-original proportions.' : 'Relative horizontal scale ' + Math.round(distortion*100) + ' percent.'));
    return distortion;
  }
  function draw(w,h) {
    const old = oldSize(w,h);
    const next = newSize(w,h);
    const ratio = frame('before',old,[w,h]);
    frame('after',next,next);
    const pct = Math.round(ratio*100);
    const summary = pct === 100 ?
      'At this size there’s less than a 1% change in proportions. Try the cinema preset.' :
      'The second resize makes the end image ' + Math.abs(pct-100) + '% ' +
      (pct < 100 ? 'narrower' : 'wider') + ' relative to its height. The updated path skips that stretch.';
    id('summary').textContent = summary;
    id('dims').textContent = w + ' × ' + h;
    slider.setAttribute('aria-valuetext',w + ' by ' + h + ' pixels');
    for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.size === w + ',' + h));
  }
  function preset(button) {
    const [w,h] = button.dataset.size.split(',').map(Number);
    slider.min = Math.round(h * .5);
    slider.max = Math.round(h * 2.7);
    slider.value = w;
    draw(w,h);
  }
  for (const b of buttons) b.addEventListener('click',() => preset(b));
  slider.addEventListener('input',() => draw(Number(slider.value),Number(slider.min)*2));
  preset(buttons[0]);
  id('wide').hidden = false;
})();
