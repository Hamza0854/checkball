/* Checkball landing page behaviour. Uses Bootstrap for the menu and accordion, GSAP + ScrollTrigger for motion. */
(() => {
  'use strict';

  // EDIT: your WhatsApp number in international format, digits only.
  const WHATSAPP_NUMBER = '920000000000';
  const FEES = { '1v1': 'Rs 1,500', '3x3': 'Rs 6,000' };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- Court game ---------- */
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, parent) => {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    parent.append(node);
    return node;
  };
  const trail = svg('polyline', { class: 'trail' }, $('#players'));
  // 0, 2 and 4 are white. 1, 3 and 5 are black. Each black player guards the number before.
  const START = {
    '1v1': [[375, 462], [375, 384], [-60, 230], [-60, 260], [810, 150], [810, 180]],
    '3x3': [[375, 462], [375, 384], [105, 215], [195, 190], [610, 215], [525, 190]]
  };
  // Each step: seconds, where players go, who holds the ball. shot: true sends it to the rim.
  const PLAYS = {
    '1v1': [
      [[.7, { 0: [300, 420], 1: [318, 350] }, 0], [.45, { 0: [440, 392], 1: [352, 340] }, 0], [.6, { 0: [505, 270], 1: [430, 268] }, 0], [.45, { 0: [462, 190], 1: [418, 236] }, 0], [.65, {}, 0, true, 1]],
      [[.6, { 0: [455, 430], 1: [430, 356] }, 0], [.5, { 0: [560, 400], 1: [470, 330] }, 0], [.4, { 0: [600, 424], 1: [508, 340] }, 0], [.95, {}, 0, true, 2]],
      [[.6, { 0: [330, 380], 1: [345, 310] }, 0], [.5, { 0: [282, 262], 1: [335, 250] }, 0], [.4, { 0: [240, 300], 1: [318, 232] }, 0], [.8, {}, 0, true, 1]]
    ],
    '3x3': [
      [[.6, { 0: [300, 440], 1: [318, 372] }, 0], [.45, { 2: [130, 270], 3: [205, 225] }, 2], [.7, { 0: [330, 220], 1: [300, 330], 4: [650, 120] }, 2], [.4, { 0: [352, 150] }, 0], [.55, {}, 0, true, 1]],
      [[.5, { 4: [470, 330], 5: [480, 250] }, 0], [.6, { 0: [545, 400], 1: [440, 382] }, 0], [.6, { 4: [420, 160], 5: [520, 330], 2: [70, 110] }, 0], [.4, { 0: [560, 410] }, 4], [.5, {}, 4, true, 1]],
      [[.5, { 0: [410, 400], 1: [392, 330] }, 0], [.45, { 4: [660, 160], 5: [575, 160] }, 4], [.5, { 2: [250, 420], 3: [215, 260] }, 0], [.4, { 2: [240, 432] }, 2], [1, {}, 2, true, 2]]
    ]
  };
  const TARGET = { '1v1': 11, '3x3': 21 };
  const RIM = [375, 78.75];
  const spots = START['1v1'].map(([x, y]) => ({ x, y }));
  const tokens = spots.map((_, i) => {
    const group = svg('g', { class: `player ${i % 2 ? 'defend' : 'attack'}` }, $('#players'));
    svg('circle', { r: 24 }, group);
    return group;
  });
  const ball = { x: 0, y: 0, lift: 0 };
  const ballToken = svg('circle', { r: 12, class: 'ball-token' }, $('#players'));
  let format = '1v1';
  let score = [0, 0];
  let playIndex = 0;
  let game = null;
  let courtVisible = false;
  let paused = false;

  const draw = () => {
    tokens.forEach((token, i) => token.setAttribute('transform', `translate(${spots[i].x} ${spots[i].y})`));
    ballToken.setAttribute('transform', `translate(${ball.x} ${ball.y - ball.lift * 26}) scale(${1 + ball.lift})`);
  };
  const hold = (i, x = spots[i].x, y = spots[i].y) => ({ x: x + 27, y: y - 14 });

  function nextPlay() {
    const plays = PLAYS[format];
    const steps = plays[playIndex % plays.length];
    const side = playIndex % 5 === 3 || playIndex % 5 === 1 ? 1 : 0; // possession changes hands
    playIndex += 1;
    tokens.forEach((token, i) => token.setAttribute('class', `player ${(i % 2 === 0) === (side === 0) ? 'attack' : 'defend'}`));
    const clock = { left: format === '1v1' ? 10 : 12 };
    const points = [];
    game = gsap.timeline({ onUpdate: draw, onComplete: nextPlay });
    START[format].forEach(([x, y], i) => game.to(spots[i], { x, y, duration: .8, ease: 'power3.inOut' }, 0));
    game.to(ball, { ...hold(0, ...START[format][0]), lift: 0, duration: .8, ease: 'power3.inOut' }, 0);
    game.set(trail, { attr: { points: '' }, opacity: .9 }, .8);
    let at = .95;
    let holder = 0;
    const where = START[format].map((spot) => [...spot]);
    points.push(START[format][0].join());
    steps.forEach(([seconds, moves, to, shot, worth]) => {
      Object.entries(moves).forEach(([i, [x, y]]) => {
        game.to(spots[i], { x, y, duration: seconds, ease: 'power2.inOut' }, at);
        where[i] = [x, y];
      });
      if (shot) {
        points.push(RIM.join());
        game.to(ball, { x: RIM[0], y: RIM[1], duration: seconds, ease: 'none' }, at);
        game.to(ball, { lift: 1.1, duration: seconds / 2, ease: 'power2.out', yoyo: true, repeat: 1 }, at);
        game.call(() => {
          score[side] += worth;
          const board = $(side ? '#score-b' : '#score-a');
          board.textContent = score[side];
          gsap.fromTo(board, { yPercent: -45, color: '#ff8a4f' }, { yPercent: 0, color: '#fff', duration: .6, ease: 'bounce.out' });
          gsap.fromTo('.rim', { attr: { r: 26 } }, { attr: { r: 11.5 }, duration: .7, ease: 'elastic.out(1, .4)' });
          if (score[side] >= TARGET[format]) gsap.delayedCall(1.2, resetScore);
        }, null, at + seconds);
      } else {
        const passing = to !== holder;
        points.push(where[to].join());
        game.to(ball, { ...hold(to, ...where[to]), duration: seconds, ease: passing ? 'power1.out' : 'power2.inOut' }, at);
        if (passing) game.to(ball, { lift: .35, duration: seconds / 2, yoyo: true, repeat: 1 }, at);
        holder = to;
      }
      const shown = points.join(' ');
      game.set(trail, { attr: { points: shown } }, at + seconds);
      at += seconds + .08;
    });
    game.to(clock, { left: `-=${at - .8}`, duration: at - .8, ease: 'none', onUpdate: () => { $('#clock').textContent = Math.ceil(clock.left); } }, .8);
    game.to(trail, { opacity: 0, duration: .5 }, at + .35);
    if (paused || !courtVisible) game.pause();
  }

  function resetScore() {
    score = [0, 0];
    $('#score-a').textContent = $('#score-b').textContent = 0;
  }

  function showFormat(next) {
    format = next;
    $(`#view-${next}`).checked = true;
    $$('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== next; });
    if (game) game.kill();
    resetScore();
    playIndex = 0;
    if (calm) {
      START[next].forEach(([x, y], i) => Object.assign(spots[i], { x, y }));
      Object.assign(ball, hold(0));
      draw();
    } else {
      gsap.set(trail, { attr: { points: '' } });
      nextPlay();
      if (game.paused()) game.time(.8); // off screen: show the starting positions
    }
    draw();
  }

  $('#play-toggle').addEventListener('click', (event) => {
    paused = !paused;
    game.paused(paused);
    event.target.textContent = paused ? 'Play the game' : 'Pause the game';
  });

  /* Entry form */
  const form = $('#entry-form');
  const review = $('#review');

  function pickFormat(format) {
    const isTeam = format === '3x3';
    $(`#pick-${format}`).checked = true;
    $('#fee').textContent = FEES[format];
    $('#pass-format').textContent = format;
    $('#name-label').textContent = isTeam ? "Captain's full name" : 'Your full name';
    $$('[data-team]').forEach((field) => {
      field.hidden = !isTeam;
      field.querySelector('input').disabled = !isTeam;
    });
    updatePass();
  }

  /* The pass fills in as the visitor types */
  function updatePass() {
    const isTeam = $('#pick-3x3').checked;
    const text = (id) => $(id).value.trim();
    $('#pass-name').textContent = (isTeam ? text('#team') : text('#name')) || (isTeam ? 'Team name' : 'Your name');
    $('#pass-meta').textContent = [text('#category') || 'Category', text('#city') || 'city'].join(', ');
  }

  function closeReview() {
    review.hidden = true;
    form.hidden = false;
  }

  function entryRows() {
    const data = new FormData(form);
    const isTeam = data.get('format') === '3x3';
    return [
      ['Format', data.get('format')],
      ['Team', data.get('team')],
      [isTeam ? 'Captain' : 'Player', data.get('name')],
      ['Player 2', data.get('p2')],
      ['Player 3', data.get('p3')],
      ['Substitute', data.get('p4')],
      ['WhatsApp', data.get('phone')],
      ['Category', data.get('category')],
      ['City', data.get('city')],
      ['Entry fee', FEES[data.get('format')]]
    ].filter(([, value]) => value && value.trim());
  }

  const markField = (field) => {
    const hasText = field.type === 'checkbox' || field.value.trim() !== '';
    field.setCustomValidity(field.required && !hasText ? 'Required' : '');
    field.setAttribute('aria-invalid', String(!field.checkValidity()));
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    form.querySelectorAll('.form-control, .form-select, .form-check-input').forEach(markField);
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      form.querySelector('.form-control:invalid, .form-select:invalid, .form-check-input:invalid').focus();
      return;
    }

    const rows = entryRows();
    $('#review-list').replaceChildren(...rows.map(([label, value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      row.append(dt, dd);
      return row;
    }));
    const message = ['Checkball entry', ...rows.map(([label, value]) => `${label}: ${value}`)].join('\n');
    $('#send').href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    form.hidden = true;
    review.hidden = false;
    review.focus({ preventScroll: true });
    review.scrollIntoView({ block: 'center' });
  });

  form.addEventListener('input', (event) => {
    updatePass();
    if (form.classList.contains('was-validated') && event.target.matches('.form-control, .form-select, .form-check-input')) markField(event.target);
  });

  $('#edit').addEventListener('click', () => { closeReview(); $('#name').focus(); });
  $$('[name="format"]').forEach((input) => input.addEventListener('change', () => pickFormat(input.value)));
  $$('[name="format-view"]').forEach((input) => input.addEventListener('change', () => showFormat(input.value)));
  $$('[data-pick]').forEach((link) => link.addEventListener('click', () => {
    closeReview();
    pickFormat(link.dataset.pick);
    showFormat(link.dataset.pick);
  }));

  /* Close the mobile menu after choosing a link */
  $('#menu').addEventListener('click', (event) => {
    if (event.target.closest('a') && $('#menu').classList.contains('show')) {
      bootstrap.Collapse.getOrCreateInstance($('#menu')).hide();
    }
  });

  /* Days left until entries close, counted in whole local days */
  const [y, m, d] = $('#deadline').dateTime.split('-').map(Number);
  const now = new Date();
  const days = Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  $('#days-left').textContent = days > 1 ? `${days} days left` : days === 1 ? '1 day left' : days === 0 ? 'Last day to enter' : 'Entries are closed';
  $('#nav-days').textContent = days > 1 ? `${days} days left to enter` : $('#days-left').textContent;
  $('#year').textContent = now.getFullYear();

  showFormat('1v1');
  pickFormat($('[name="format"]:checked').value);
  /* Frames are packed into sheets to save requests. Cut one sheet into its frames. */
  async function cutSheet(url, columns, rows, width, height, store, first, total) {
    const sheet = new Image();
    sheet.src = url;
    await sheet.decode();
    await Promise.all([...Array(columns * rows).keys()].filter((i) => first + i < total).map(async (i) => {
      store[first + i] = await createImageBitmap(sheet, (i % columns) * width, Math.floor(i / columns) * height, width, height);
    }));
  }

  /* ---------- Opening shot ----------
     64 frames on wide screens, 32 on phones, drawn to a canvas as the page scrolls.
     The headline lies on the floor. #front redraws everything inside the hoop on top of it,
     and as the camera drops the growing hoop pushes the two words off the court. */
  const small = matchMedia('(max-width: 767.98px), (max-aspect-ratio: 1/1)').matches;
  const FRAMES = small ? 32 : 64;
  const HOOP = [.1475, .1485, .1499, .1516, .1537, .1562, .159, .1623, .166, .1702, .1749, .1803, .1863, .193, .2006, .2092, .2188, .2298, .2423, .2566, .2731, .2923, .3148, .3415, .3736, .4129, .4619, .5247, .6076, .722, .8898]; // hoop radius as a share of picture width
  const back = $('#shot');
  const front = $('#front');
  const backPen = back.getContext('2d');
  const frontPen = front.getContext('2d');
  const frames = [];
  const shot = { frame: 0 };
  let painted = -1;

  function paintShot(force) {
    let i = Math.round(shot.frame);
    while (i > 0 && !frames[i]) i -= 1; // fall back to the nearest frame that has loaded
    if (!frames[i] || (i === painted && force !== true)) return;
    painted = i;
    const image = frames[i];
    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    const { width: w, height: h } = back;
    // Phones: the picture fills the top of the screen and the text sits below it
    const scale = small ? Math.max(w, .64 * h) / ih : Math.max(w / iw, h / ih) * 1.002;
    const dw = iw * scale;
    const dh = ih * scale;
    const x = (w - dw) / 2;
    const y = small ? 0 : (h - dh) / 2;
    backPen.drawImage(image, x, y, dw, dh);
    if (small) return;

    const radius = (HOOP[i] ?? 9) * dw;
    const push = Math.min((radius - HOOP[0] * dw) / w * back.clientWidth * 1.6, innerWidth);
    $('.red').style.translate = `${-push}px 0`;
    $('.wood').style.translate = `${push}px 0`;
    frontPen.clearRect(0, 0, w, h);
    if (radius > w * .6) return; // the words are gone by now
    frontPen.save();
    frontPen.beginPath();
    frontPen.arc(w / 2, h / 2, radius, 0, Math.PI * 2);
    frontPen.clip();
    frontPen.drawImage(image, x, y, dw, dh);
    frontPen.restore();
  }
  function sizeShot() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    [back, front].forEach((canvas) => {
      canvas.width = Math.round(back.clientWidth * ratio);
      canvas.height = Math.round(back.clientHeight * ratio);
    });
    paintShot(true);
  }
  // Sheets load in order, so the start of the shot is ready first
  async function loadShot() {
    await $('#still').decode().catch(() => {});
    frames[0] = $('#still');
    sizeShot();
    if (calm) return;
    for (let i = 0; i < FRAMES / 8; i += 1) {
      try {
        await cutSheet(`assets/img/shot/${small ? 'phone' : 'wide'}-${i}.webp`, 2, 4, small ? 720 : 1600, small ? 720 : 900, frames, i * 8, FRAMES);
        if (!i) frames[0] = $('#still'); // sharper than the sheet
        paintShot(true);
      } catch { /* the nearest loaded frame stays on screen */ }
    }
  }
  addEventListener('resize', sizeShot);
  loadShot();

  /* Header: progress line and current section */
  const links = [...$$('.nav-link')];
  const sections = links.map((link) => $(link.hash));
  const onScroll = () => {
    $('#progress').style.transform = `scaleX(${scrollY / (document.documentElement.scrollHeight - innerHeight)})`;
    const passed = sections.filter((section) => section.getBoundingClientRect().top < innerHeight * .4).length - 1;
    const atForm = $('#enter').getBoundingClientRect().top < innerHeight * .4;
    links.forEach((link, i) => link.classList.toggle('here', i === passed && !atForm));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (calm) return;

  /* ---------- Motion ---------- */

  /* On load the ball drops into the hoop and the words slide out from under it */
  if (small) {
    gsap.from('.word i', { yPercent: 105, duration: 1.1, stagger: .12, ease: 'power4.out' });
    gsap.from('.sub, .hero-foot', { opacity: 0, y: 24, duration: .9, stagger: .1, delay: .5, ease: 'power4.out' });
  } else {
    gsap.timeline()
      .from(front, { scale: 2.1, duration: 1.1, ease: 'bounce.out' }, 0)
      .from('.red i', { xPercent: 110, duration: 1.3, ease: 'power4.out' }, .35)
      .from('.wood i', { xPercent: -110, duration: 1.3, ease: 'power4.out' }, .35)
      .from('.sub, .when, .hero-foot .btn, .cue span', { opacity: 0, y: 26, duration: .8, stagger: .07, ease: 'power3.out', clearProps: 'transform' }, .95);

    /* The floor and ball drift one way and the words the other */
    const stage = $('.stage');
    const drift = (target, property) => gsap.quickTo(target, property, { duration: 1, ease: 'power3.out' });
    const floorX = [drift(back, 'x'), drift(front, 'x')];
    const floorY = [drift(back, 'y'), drift(front, 'y')];
    const wordX = drift('.shot h1', 'x');
    const lean = (x, y) => {
      floorX.forEach((move) => move(x * -22));
      floorY.forEach((move) => move(y * -20));
      wordX(x * 16);
      stage.dataset.side = Math.abs(x) < .12 ? '' : x < 0 ? 'red' : 'wood';
    };
    stage.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'touch') lean(event.clientX / innerWidth - .5, event.clientY / innerHeight - .5);
    });
    stage.addEventListener('pointerleave', () => lean(0, 0));
  }

  gsap.set('#shot-facts', { autoAlpha: 0 });
  gsap.timeline({ scrollTrigger: { trigger: '.shot', start: 'top top', end: 'bottom bottom', scrub: .5 } })
    .to(shot, { frame: FRAMES - 1, duration: 1, ease: 'none', onUpdate: paintShot }, 0)
    .to('.cue', { autoAlpha: 0, duration: .05 }, .02)
    .to(small ? '.shot h1, #hero-foot' : '.sub, #hero-foot', { autoAlpha: 0, duration: .1 }, .14)
    .to('#shot-facts', { autoAlpha: 1, duration: .05 }, .56)
    .from('#shot-facts dl > div, #shot-facts .sample-note', { y: 90, opacity: 0, duration: .14, stagger: .04, ease: 'power3.out' }, .56);

  /* Headings: each word rises out of its own line */
  $$('[data-reveal]').forEach((heading) => {
    const words = heading.textContent.trim().split(/\s+/);
    heading.replaceChildren(...words.flatMap((word, i) => {
      const clip = document.createElement('span');
      const inner = document.createElement('span');
      clip.className = 'w';
      inner.textContent = word;
      clip.append(inner);
      return i ? [' ', clip] : [clip];
    }));
    gsap.from(heading.querySelectorAll('.w > span'), {
      yPercent: 115, rotate: 5, transformOrigin: '0 100%', duration: 1, stagger: .06, ease: 'power4.out',
      scrollTrigger: { trigger: heading, start: 'top 88%' }
    });
  });

  gsap.fromTo('#band', { xPercent: 0 }, { xPercent: -42, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: .4 } });

  /* Court lies flat like a floor, then stands up */
  gsap.fromTo('#tilt', { rotateX: 58, scale: .92 }, { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.court-wrap', start: 'top 95%', end: 'top 22%', scrub: .5 } });
  ScrollTrigger.create({
    trigger: '.court-wrap', start: 'top 85%', end: 'bottom 10%',
    onToggle: ({ isActive }) => { courtVisible = isActive; if (game && !paused) game.paused(!isActive); }
  });

  /* Prize total rolls like a scoreboard */
  const purse = $('#purse');
  purse.replaceChildren(...[...purse.dataset.value].map((character) => {
    const cell = document.createElement('span');
    if (!/\d/.test(character)) { cell.textContent = character === ' ' ? '\u00a0' : character; return cell; }
    cell.className = 'd';
    const reel = document.createElement('span');
    const last = 10 + Number(character);
    for (let n = 0; n <= last; n += 1) {
      const digit = document.createElement('i');
      digit.textContent = n % 10;
      reel.append(digit);
    }
    reel.dataset.stop = last / (last + 1) * -100;
    cell.append(reel);
    return cell;
  }));
  gsap.to('#purse .d > span', {
    yPercent: (i, reel) => Number(reel.dataset.stop), duration: 2.2, stagger: .14, ease: 'power4.inOut',
    scrollTrigger: { trigger: '.purse', start: 'top 82%' }
  });
  gsap.from('.prizes tbody tr', { xPercent: 12, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.prizes table', start: 'top 80%' } });

  /* Gold ball turns with the scroll, or by dragging */
  const goldPen = $('#gold').getContext('2d');
  const goldFrames = [];
  const turn = { scroll: 0, drag: 0 };
  function paintGold() {
    const image = goldFrames[((Math.round(turn.scroll + turn.drag) % 36) + 36) % 36];
    if (!image) return;
    $('#gold-wrap img').style.visibility = 'hidden';
    goldPen.clearRect(0, 0, 720, 720);
    goldPen.drawImage(image, 0, 0, 720, 720);
  }
  ScrollTrigger.create({
    trigger: '.prizes', start: 'top 250%', once: true,
    onEnter: () => { for (let i = 0; i < 4; i += 1) cutSheet(`assets/img/gold/spin-${i}.webp`, 3, 3, 720, 720, goldFrames, i * 9, 36).then(paintGold, () => {}); }
  });
  gsap.to(turn, { scroll: 90, ease: 'none', onUpdate: paintGold, scrollTrigger: { trigger: '.prizes', start: 'top bottom', end: 'bottom top', scrub: .8 } });
  gsap.fromTo('#gold-wrap', { y: 120 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '.prizes', start: 'top bottom', end: 'bottom top', scrub: .8 } });
  let grab = null;
  $('#gold-wrap').addEventListener('pointerdown', (event) => {
    grab = { x: event.clientX, from: turn.drag, last: 0 };
    gsap.killTweensOf(turn, 'drag');
    event.currentTarget.setPointerCapture(event.pointerId);
  });
  $('#gold-wrap').addEventListener('pointermove', (event) => {
    if (!grab) return;
    const target = grab.from + (event.clientX - grab.x) / 9;
    grab.last = target - turn.drag;
    turn.drag = target;
    paintGold();
  });
  const release = () => {
    if (!grab) return;
    gsap.to(turn, { drag: turn.drag + grab.last * 14, duration: 1.6, ease: 'power3.out', onUpdate: paintGold });
    grab = null;
  };
  ['pointerup', 'pointercancel'].forEach((name) => $('#gold-wrap').addEventListener(name, release));

  /* Weekend: a ball rolls down each timetable, Saturday sinks back as Sunday covers it */
  $$('.day').forEach((day) => {
    const track = day.querySelector('.track');
    gsap.to(day.querySelector('.track i'), {
      y: () => track.offsetHeight - 22, ease: 'none',
      scrollTrigger: { trigger: day, start: 'top 45%', end: 'top -10%', scrub: .6, invalidateOnRefresh: true }
    });
  });
  gsap.matchMedia().add('(min-width: 992px) and (min-height: 760px)', () => {
    gsap.to('.sat .container-xl', { scale: .9, opacity: .25, ease: 'none', scrollTrigger: { trigger: '.sun', start: 'top bottom', end: 'top top', scrub: true } });
  });

  gsap.fromTo('.rules-image img', { yPercent: 0 }, { y: () => -($('.rules-image img').offsetHeight - $('.rules-image').offsetHeight), ease: 'none', scrollTrigger: { trigger: '.rules-image', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });

  /* Entry pass swings in, then follows the pointer */
  gsap.from('#pass', { rotateY: -70, rotateX: 18, opacity: 0, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.pass-space', start: 'top 85%' } });
  if (matchMedia('(hover: hover)').matches) {
    const tiltX = gsap.quickTo('#pass', 'rotateX', { duration: .6, ease: 'power2.out' });
    const tiltY = gsap.quickTo('#pass', 'rotateY', { duration: .6, ease: 'power2.out' });
    $('.pass-space').addEventListener('pointermove', (event) => {
      const box = $('.pass-space').getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - .5;
      const y = (event.clientY - box.top) / box.height - .5;
      tiltY(x * 22);
      tiltX(y * -16);
      $('#pass').style.setProperty('--sheen', `${70 - x * 90}%`);
    });
    $('.pass-space').addEventListener('pointerleave', () => { tiltX(0); tiltY(0); });
  }

  /* Footer letters drop and bounce like balls */
  const mark = $('#mark');
  mark.replaceChildren(...[...mark.textContent].map((letter) => {
    const span = document.createElement('span');
    span.textContent = letter;
    span.addEventListener('pointerenter', () => {
      if (!gsap.isTweening(span)) gsap.timeline().to(span, { yPercent: -28, duration: .22, ease: 'power2.out' }).to(span, { yPercent: 0, duration: .7, ease: 'bounce.out' });
    });
    return span;
  }));
  gsap.from('#mark span', { yPercent: -160, duration: 1.3, stagger: .07, ease: 'bounce.out', scrollTrigger: { trigger: '#mark', start: 'top 92%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
