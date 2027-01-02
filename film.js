/* Turns memories into a film: played on the screen, or saved as one video file.
   items: [{ type: 'video' | 'photo', url, date, caption }] in date order. */
const Film = (() => {
  'use strict';

  const PHOTO_MS = 3000;
  const CARD_MS = 1800;

  const niceDate = ms => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const dayOf = (items, item) => {
    const midnight = ms => new Date(ms).setHours(0, 0, 0, 0);
    return `Day ${Math.round((midnight(item.date) - midnight(items[0].date)) / 86400000) + 1}`;
  };

  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  const canExport = () => Boolean(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream &&
    (window.AudioContext || window.webkitAudioContext));

  /* ---------- on screen ---------- */

  function play(root, items, title, onClose) {
    const video = el('video');
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    const photo = el('img');
    photo.alt = '';
    const card = el('div', 'film-card');
    const caption = el('div', 'film-caption');
    const count = el('span', '', `${items.length} ${items.length === 1 ? 'memory' : 'memories'}`);
    const close = el('button', 'round close');
    close.setAttribute('aria-label', 'Close');
    close.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${CROSS}</svg>`;
    const start = el('button', 'film-button primary', 'Play');
    const next = el('button', 'film-button', 'Next');
    const save = el('button', 'film-button', 'Make one video');
    const status = el('p', 'film-status');
    const top = el('div', 'film-top');
    const bottom = el('div', 'film-bottom');
    top.append(count, close);
    bottom.append(start, next, save);
    card.append(el('h2', '', title), el('p', '', items.length > 1
      ? `${niceDate(items[0].date)} to ${niceDate(items[items.length - 1].date)}`
      : niceDate(items[0].date)));
    root.replaceChildren(video, photo, card, caption, status, top, bottom);
    root.className = 'film';
    root.hidden = false;
    photo.hidden = video.hidden = next.hidden = true;
    if (!canExport()) save.hidden = true;

    let index = -1;
    let timer = 0;
    let closed = false;
    let cancelExport = null;

    function show(i) {
      clearTimeout(timer);
      if (closed) return;
      video.pause();
      index = i;
      photo.hidden = video.hidden = true;
      if (i >= items.length) {
        card.replaceChildren(el('h2', '', 'To be continued'), el('p', '', 'Your next scene is waiting.'));
        card.hidden = false;
        caption.textContent = '';
        start.textContent = 'Watch again';
        start.hidden = false;
        next.hidden = true;
        count.textContent = 'The end';
        return;
      }
      const item = items[i];
      card.hidden = true;
      start.hidden = true;
      next.hidden = false;
      count.textContent = `${i + 1} of ${items.length}`;
      caption.textContent = `${dayOf(items, item)} · ${niceDate(item.date)}${item.caption ? `\n${item.caption}` : ''}`;
      if (item.type === 'photo') {
        photo.src = item.url;
        photo.hidden = false;
        timer = setTimeout(() => show(i + 1), PHOTO_MS);
      } else {
        video.src = item.url;
        video.hidden = false;
        video.play().catch(err => {
          if (err.name !== 'NotAllowedError' || index !== i) return;
          video.controls = true; // the phone wants a tap
        });
      }
    }

    video.addEventListener('ended', () => show(index + 1));
    video.addEventListener('error', () => { if (!video.hidden) timer = setTimeout(() => show(index + 1), 500); });

    start.addEventListener('click', () => show(0));
    next.addEventListener('click', () => show(index + 1));

    function finish() {
      closed = true;
      clearTimeout(timer);
      if (cancelExport) cancelExport();
      video.pause();
      video.removeAttribute('src');
      root.hidden = true;
      root.replaceChildren();
      onClose();
    }
    close.addEventListener('click', finish);

    save.addEventListener('click', () => {
      clearTimeout(timer);
      video.pause();
      start.hidden = next.hidden = save.hidden = video.hidden = photo.hidden = true;
      caption.textContent = '';
      card.hidden = true;
      const job = exportVideo(items, title, message => { status.textContent = message; });
      cancelExport = job.cancel;
      root.insertBefore(job.canvas, status);
      job.done.then(blob => {
        if (closed) return;
        status.textContent = 'Your film is ready.';
        const keep = el('button', 'film-button primary', 'Save the film');
        keep.addEventListener('click', () => share(blob));
        bottom.append(keep);
      }).catch(() => {
        if (!closed) status.textContent = 'This phone could not build the video. You can still watch it here with Play.';
        job.canvas.remove();
        start.hidden = false;
      });
    });

    return finish;
  }

  async function share(blob) {
    const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
    const file = new File([blob], `set-sail-film.${ext}`, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const link = el('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  /* ---------- as a file ---------- */

  // Draws every memory onto a canvas and records it. It takes as long as the film lasts.
  // Must be called straight from a tap, so the phone allows the sound.
  function exportVideo(items, title, report) {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 1280;
    canvas.className = 'film-canvas';
    const ctx = canvas.getContext('2d');
    let cancelled = false;
    let audio;

    const video = document.createElement('video');
    video.playsInline = true;
    video.setAttribute('playsinline', '');

    function frame(source, width, height, lines) {
      ctx.fillStyle = '#1f2233';
      ctx.fillRect(0, 0, 720, 1280);
      if (source && width && height) {
        const scale = Math.min(720 / width, 1280 / height);
        ctx.drawImage(source, (720 - width * scale) / 2, (1280 - height * scale) / 2, width * scale, height * scale);
      }
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,.7)';
      ctx.shadowBlur = 12;
      lines.forEach(([line, size, y]) => {
        ctx.font = `600 ${size}px Poppins, sans-serif`;
        ctx.fillText(line, 360, y, 660);
      });
      ctx.shadowBlur = 0;
    }

    // Keeps drawing until isDone says so.
    const roll = (draw, isDone) => new Promise((resolve, reject) => {
      const tick = () => {
        if (cancelled) { reject(new Error('cancelled')); return; }
        draw();
        if (isDone()) resolve(); else requestAnimationFrame(tick);
      };
      tick();
    });
    const hold = (ms, draw) => {
      const end = performance.now() + ms;
      return roll(draw, () => performance.now() >= end);
    };

    async function record() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audio = new AudioCtx();
      const sound = audio.createMediaStreamDestination();
      audio.createMediaElementSource(video).connect(sound);
      const soundOn = audio.resume();
      const first = items.find(i => i.type === 'video');
      if (first) {
        video.src = first.url;
        video.play().catch(() => {});
        video.pause();
      }

      const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]);
      const mimeType = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4000000 });
      const chunks = [];
      recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
      const stopped = new Promise((resolve, reject) => {
        recorder.onstop = resolve;
        recorder.onerror = reject;
      });

      await soundOn; // recording without sound running can give an empty file
      frame(null, 0, 0, [[title, 56, 640]]);
      recorder.start(1000);
      try {
        await hold(CARD_MS, () => frame(null, 0, 0, [[title, 56, 610], [niceDate(items[0].date), 32, 680]]));
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          report(`Making your film: ${i + 1} of ${items.length}. Keep this screen open.`);
          const lines = [[`${dayOf(items, item)} · ${niceDate(item.date)}`, 34, 1190]];
          if (item.caption) lines.push([item.caption, 30, 1240]);
          if (item.type === 'photo') {
            const image = new Image();
            image.src = item.url;
            await image.decode();
            await hold(PHOTO_MS, () => frame(image, image.naturalWidth, image.naturalHeight, lines));
          } else {
            video.src = item.url;
            await video.play();
            let seen = -1;
            let since = performance.now();
            await roll(() => frame(video, video.videoWidth, video.videoHeight, lines), () => {
              if (video.currentTime !== seen) { seen = video.currentTime; since = performance.now(); }
              return video.ended || performance.now() - since > 5000; // never hang on a stuck clip
            });
          }
        }
        await hold(CARD_MS, () => frame(null, 0, 0, [['To be continued', 52, 640]]));
      } finally {
        if (recorder.state !== 'inactive') recorder.stop();
        video.pause();
      }
      await stopped;
      audio.close();
      return new Blob(chunks, { type: recorder.mimeType || mimeType });
    }

    return { canvas, done: record(), cancel: () => { cancelled = true; } };
  }

  return { play, niceDate };
})();
