document.documentElement.classList.add('js');

const menu = document.querySelector('[data-menu]');
const nav = document.getElementById('main-nav');
if (menu && nav) {
  const setMenu = (open) => {
    nav.toggleAttribute('data-visible', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  menu.addEventListener('click', () => setMenu(!nav.hasAttribute('data-visible')));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.hasAttribute('data-visible')) {
      setMenu(false);
      menu.focus();
    }
  });
}

const quickSearch = document.getElementById('quick-search');
if (quickSearch?.showModal) {
  const search = document.getElementById('quick-q');
  function openSearch() {
    quickSearch.showModal();
    search.focus();
  }
  document.querySelectorAll('[data-search]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openSearch();
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,[contenteditable]')) return;
    event.preventDefault();
    openSearch();
  });
}

for (const dialog of document.querySelectorAll('dialog:not(.art-viewer)')) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}

const viewer = document.getElementById('art-viewer');
if (viewer?.showModal) {
  const canvas = viewer.querySelector('.viewer-canvas');
  const art = canvas.querySelector('img');
  const scaleOutput = viewer.querySelector('[data-scale]');
  const pointers = new Map();
  const transform = { x: 0, y: 0, scale: 1 };
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  function update() {
    const maxX = Math.max(0, (art.offsetWidth * transform.scale - canvas.clientWidth) / 2);
    const maxY = Math.max(0, (art.offsetHeight * transform.scale - canvas.clientHeight) / 2);
    transform.x = clamp(transform.x, -maxX, maxX);
    transform.y = clamp(transform.y, -maxY, maxY);
    art.style.transform = `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`;
    const text = `${Math.round(transform.scale * 100)}%`;
    if (scaleOutput.value !== text) scaleOutput.value = text;
    canvas.toggleAttribute('data-panning', transform.scale > 1);
  }

  function zoom(nextScale, centerX = 0, centerY = 0) {
    const bounded = clamp(nextScale, 1, 6);
    const factor = bounded / transform.scale;
    transform.x = centerX + (transform.x - centerX) * factor;
    transform.y = centerY + (transform.y - centerY) * factor;
    transform.scale = bounded;
    update();
  }
  function adjustAtPoint(scale, clientX, clientY) {
    const { left, width, top, height } = canvas.getBoundingClientRect();
    zoom(scale, clientX - left - width / 2, clientY - top - height / 2);
  }
  function reset() {
    Object.assign(transform, { x: 0, y: 0, scale: 1 });
    update();
  }

  document.querySelectorAll('[data-open-viewer]').forEach((opener) => {
    opener.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      viewer.showModal();
      reset();
      canvas.focus();
    });
  });
  viewer.querySelector('[data-zoom=in]').addEventListener('click', () => zoom(transform.scale * 1.38));
  viewer.querySelector('[data-zoom=out]').addEventListener('click', () => zoom(transform.scale / 1.38));
  viewer.querySelector('[data-zoom=reset]').addEventListener('click', reset);
  viewer.addEventListener('close', () => {
    pointers.clear();
    canvas.removeAttribute('data-dragging');
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    adjustAtPoint(transform.scale * Math.exp(-event.deltaY * .002), event.clientX, event.clientY);
  }, { passive: false });
  canvas.addEventListener('dblclick', (event) => adjustAtPoint(transform.scale > 1 ? 1 : 2, event.clientX, event.clientY));
  canvas.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === '+' || key === '=') zoom(transform.scale * 1.38);
    else if (key === '-') zoom(transform.scale / 1.38);
    else if (key === '0') reset();
    else if (key === 'ArrowLeft') transform.x += 32;
    else if (key === 'ArrowRight') transform.x -= 32;
    else if (key === 'ArrowUp') transform.y += 32;
    else if (key === 'ArrowDown') transform.y -= 32;
    else return;
    event.preventDefault();
    update();
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (transform.scale > 1) canvas.setAttribute('data-dragging', '');
  });
  canvas.addEventListener('pointermove', (event) => {
    const old = pointers.get(event.pointerId);
    if (!old) return;
    const next = [event.clientX, event.clientY];
    pointers.set(event.pointerId, next);
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const before = Math.hypot(old[0] - other[0], old[1] - other[1]);
      if (!before) return;
      const factor = Math.hypot(next[0] - other[0], next[1] - other[1]) / before;
      transform.x += (next[0] - old[0]) / 2;
      transform.y += (next[1] - old[1]) / 2;
      adjustAtPoint(transform.scale * factor, (next[0] + other[0]) / 2, (next[1] + other[1]) / 2);
    } else if (transform.scale > 1) {
      transform.x += next[0] - old[0];
      transform.y += next[1] - old[1];
      update();
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => {
      pointers.delete(event.pointerId);
      if (!pointers.size) canvas.removeAttribute('data-dragging');
    });
  }
  window.addEventListener('resize', () => { if (viewer.open) update(); });
}

const progress = document.querySelector('[data-progress]');
const reading = document.querySelector('[data-reading-body]');
if (progress && reading) {
  let frame = 0;
  const drawProgress = () => {
    const rect = reading.getBoundingClientRect();
    const end = Math.max(1, rect.height + window.innerHeight / 2);
    const fraction = Math.min(1, Math.max(0, (window.innerHeight / 2 - rect.top) / end));
    progress.style.transform = `scaleX(${fraction})`;
    frame = 0;
  };
  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(drawProgress);
  }, { passive: true });
  drawProgress();
}

const citation = document.getElementById('citation');
if (citation) {
  document.querySelector('[data-copy-citation]')?.addEventListener('click', () => citation.showModal());
  citation.querySelector('[data-copy-text]').addEventListener('click', async () => {
    const element = document.getElementById('citation-text');
    const status = citation.querySelector('[data-copy-status]');
    try {
      await navigator.clipboard.writeText(element.textContent);
      status.textContent = 'Cita copiada.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(element);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'La cita quedó seleccionada para copiarla.';
    }
  });
}
document.querySelector('[data-print]')?.addEventListener('click', () => window.print());

const editor = document.querySelector('[data-article-editor]');
if (editor) {
  const fields = editor.elements;
  const textarea = fields.namedItem('body');
  const work = fields.namedItem('work');
  const artist = fields.namedItem('artist');
  work.addEventListener('change', () => { if (work.value) artist.value = ''; });
  artist.addEventListener('change', () => { if (artist.value) work.value = ''; });

  const formatters = {
    heading: (text) => `\n## ${text || 'Título de sección'}\n\n`,
    bold: (text) => `**${text || 'texto en negrita'}**`,
    italic: (text) => `*${text || 'texto en cursiva'}*`,
    link: (text) => `[${text || 'Título del enlace'}](https://)`,
    quote: (text) => `\n> ${text || 'Texto de la cita'}\n\n`,
    list: (text) => `\n- ${text || 'Elemento de la lista'}\n`
  };
  for (const button of editor.querySelectorAll('[data-format]')) {
    button.addEventListener('click', () => {
      const { selectionStart: start, selectionEnd: end, value } = textarea;
      const replacement = formatters[button.dataset.format](value.slice(start, end));
      if (value.length - (end - start) + replacement.length > textarea.maxLength) return;
      textarea.setRangeText(replacement, start, end, 'select');
      textarea.focus();
    });
  }
  editor.querySelector('[data-unpublish]')?.addEventListener('click', (event) => {
    if (!window.confirm('¿Retirar este artículo de la revista y guardarlo como borrador?')) event.preventDefault();
  });
  const preview = document.getElementById('editor-preview');
  const content = preview.querySelector('[data-preview-content]');
  let request;
  preview.addEventListener('close', () => request?.abort());
  editor.querySelector('[data-editor-preview]').addEventListener('click', async () => {
    request?.abort();
    request = new AbortController();
    content.textContent = 'Preparando vista previa…';
    preview.showModal();
    const data = new URLSearchParams();
    for (const name of ['title', 'summary', 'body']) data.set(name, fields.namedItem(name).value);
    try {
      const response = await fetch('/editorial/previsualizar', { method: 'POST', body: data, signal: request.signal });
      if (!response.ok) throw new Error('Vista previa no disponible');
      content.innerHTML = await response.text();
    } catch (error) {
      if (error.name !== 'AbortError') content.textContent = 'No se pudo cargar la vista previa. Vuelve a intentarlo.';
    }
  });
}
