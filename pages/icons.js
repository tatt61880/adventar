(() => {
  'use strict';

  const dialog = document.querySelector('.icon-show');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !dialog.showModal) return;

  const ease = (x) => {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  };

  function bind(selector, duration, still, draw) {
    const button = document.querySelector(selector);
    const graphic = button.querySelector('img, svg');
    const icon = button.querySelector('img') ?? document.querySelector('.bar img');
    if (icon.naturalWidth) button.disabled = false;
    else
      icon.addEventListener(
        'load',
        () => {
          button.disabled = false;
        },
        { once: true },
      );
    button.addEventListener('click', (clickEvent) => {
      if (dialog.open) return;
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const controller = new AbortController();
      const { signal } = controller;
      const rect = graphic.getBoundingClientRect();
      dialog.classList.toggle('from-pointer', clickEvent.detail > 0);
      dialog.showModal();
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 3, 2560 / Math.max(w, h));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const scale = Math.min(w / 320, h / 300, 2.6);
      graphic.style.visibility = 'hidden';
      let raf, timer;
      function stop() {
        controller.abort();
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        graphic.style.removeProperty('visibility');
        dialog.close();
        canvas.width = 0;
      }
      for (const type of ['click', 'cancel']) dialog.addEventListener(type, stop, { signal });
      dialog.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Tab') stop();
        },
        { signal },
      );
      const { scrollX, scrollY } = window;
      window.addEventListener(
        'scroll',
        () => {
          if (scrollX !== window.scrollX || scrollY !== window.scrollY) stop();
        },
        { signal },
      );
      for (const type of ['pagehide', 'orientationchange', 'resize']) window.addEventListener(type, stop, { signal });
      document.addEventListener('visibilitychange', stop, { signal });
      motion.addEventListener('change', stop, { signal });

      const start = performance.now();
      function tick(now) {
        const t = motion.matches ? still : Math.max(0, now - start) / 1000;
        if (t >= duration) return stop();
        const amount = ease(Math.min(t, duration - t) / 0.56);
        const size = (rect.width / 192) * (1 - amount) + scale * amount;
        const x = (rect.left + rect.width / 2) * (1 - amount) + (w / 2) * amount;
        const y = (rect.top + rect.height / 2) * (1 - amount) + (h / 2) * amount;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.imageSmoothingEnabled = false;
        draw(ctx, icon, t, amount, w / size, h / size);
        ctx.restore();
        if (motion.matches) timer = setTimeout(stop, 1800);
        else raf = requestAnimationFrame(tick);
      }
      tick(start);
    });
  }

  // 原画の48×48ドットの輪郭。余白だけを夜空に置き換え、左右で見切れた球を補う。
  const outline = new Path2D(
    'M1 11H6V10H9V9H10V8H11V7H14V8H15V9H21V7H22V6H23V5H26V6H27V7H28V8H33V7H34V6H35V5H36V4H39V5H40V6H41V9H43V10H45V11H47V26H42V27H35V31H36V33H37V35H38V37H39V39H38V40H36V39H35V41H34V42H35V43H36V45H30V44H29V42H23V43H24V44H25V46H19V45H18V41H17V42H15V41H14V39H15V30H10V29H8V28H6V27H4V26H2V25H1Z',
  );
  const lights = [
    [-58, 58, '#ed6ff2'],
    [-90, 46, '#ffe8a7'],
    [-46, -54, '#6ff45a'],
    [2, -62, '#579fff'],
    [54, -66, '#ff697c'],
    [70, 30, '#ffad30'],
    [90, 58, '#4ee9ff'],
  ];

  function glow(x, y, color, radius) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, '#ffffda');
    halo.addColorStop(0.34, color);
    halo.addColorStop(1, color + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function illuminate(ctx, icon, t, amount, w, h) {
    const night = ease(amount * 1.5);
    ctx.globalAlpha = night;
    const sky = ctx.createLinearGradient(0, -160, 0, 160);
    sky.addColorStop(0, '#08132e');
    sky.addColorStop(1, '#16345a');
    ctx.fillStyle = sky;
    ctx.fillRect(-w, -h, 2 * w, 2 * h);
    ctx.fillStyle = '#f8f8ff';
    for (let i = 0; i < 90; i++) {
      const side = 1 + (i % 3);
      ctx.globalAlpha = night * (0.52 + 0.28 * Math.sin(i + t * 2));
      const x = (((i * 0.618) % 1) - 0.5) * w + 5 * Math.sin(i + t);
      const y = ((i * i * 17 + side * t * 9) % (h + 4)) - h / 2;
      ctx.fillRect(x, y, side, side);
    }
    ctx.translate(0, amount * 22);
    ctx.globalAlpha = 1 - night;
    ctx.drawImage(icon, -96, -96, 192, 192);
    ctx.globalAlpha = night;
    ctx.strokeStyle = '#b5a972';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-58, 58);
    ctx.bezierCurveTo(-128, 27, -140, -45, -46, -54);
    ctx.lineTo(54, -66);
    ctx.bezierCurveTo(142, -57, 138, 35, 90, 58);
    ctx.lineTo(70, 30);
    ctx.stroke();
    ctx.save();
    ctx.translate(-96, -96);
    ctx.scale(4, 4);
    ctx.clip(outline);
    ctx.drawImage(icon, 0, 0, 48, 48);
    ctx.fillStyle = '#13264b66';
    ctx.fillRect(0, 0, 48, 48);
    ctx.restore();

    for (const [i, [x, y, color]] of lights.entries()) {
      ctx.globalAlpha = night;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.rect(x - 6, y - 14, 12, 28);
      ctx.rect(x - 10, y - 10, 20, 20);
      ctx.rect(x - 14, y - 6, 28, 12);
      ctx.fill();
      const lit = ease((t - 0.6 - 0.24 * i) / 0.24);
      ctx.fillStyle = 'rgba(15, 24, 60, ' + (0.72 - 0.72 * lit) + ')';
      ctx.fill();
      ctx.globalAlpha *= lit;
      glow(x, y, color, 29 + 3 * Math.cos(5 * t - i));
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 6, y - 6, 5, 5);
    }

    const star = ease((t - 2.31) / 0.52) * amount;
    if (star === 0) return;
    ctx.globalAlpha = star;
    ctx.translate(2, -62 - 53 * star);
    ctx.scale(star, star);
    glow(0, 0, '#ffe13b', 48 + 4 * Math.sin(7 * t));
    ctx.rotate(0.09 * Math.sin(5 * t));
    ctx.fillStyle = '#fff9bd';
    ctx.strokeStyle = '#ffc537';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const r = i % 2 ? 11 : 24;
      ctx.lineTo(r * Math.sin(a), -r * Math.cos(a));
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 記事の掲載日を開く。目次は25日、素数判定ドリルのソースは記事と同じ15日。
  const day = Number(document.querySelector('.calendar-icon').dataset.day);

  function calendar(ctx, icon, t, amount, w, h) {
    const edge = Math.min(t, 5.9 - t);
    const reveal = ease((edge - 0.17) / 0.34);
    const zoom = ease((edge - 1) / 0.92);
    const open = ease((edge - 1.64) / 0.72);
    const x = (((day - 1) % 5) - 2) * 50;
    const y = (Math.floor((day - 1) / 5) - 2) * 50;
    const scale = 1 + 2.72 * zoom;
    const sky = ctx.createLinearGradient(0, -160, 0, 160);
    sky.addColorStop(0, '#0b2442');
    sky.addColorStop(1, '#285068');
    ctx.globalAlpha = reveal;
    ctx.fillStyle = sky;
    ctx.fillRect(-w, -h, 2 * w, 2 * h);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = i % 3 ? '#e4f7ff99' : '#fff5ce';
      const size = (i % 3) + 1;
      ctx.fillRect((((i * 0.618) % 1) - 0.5) * w, ((i * i * 19 + size * 13 * t) % (h + 4)) - h / 2, size, size);
    }

    function box(cx, cy, side, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(cx - side / 2, cy - side / 2, side, side, r);
      ctx.fill();
    }
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-zoom * x, -zoom * y);
    box(0, 2, 267, 12, '#673d2c');
    box(0, 0, 266, 12, '#edcd8b');
    box(0, 0, 259, 9, '#fdf5de');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 18px system-ui, sans-serif';
    function door(n) {
      box(0, 0, 44, 3, n === day ? '#b52339' : n % 2 ? '#236958' : '#942e3f');
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = '#f1d494';
      ctx.strokeRect(-19, -19, 38, 38);
      ctx.fillStyle = '#fff8ca';
      if (n === day) {
        ctx.fillRect(-1, -17, 2, 4);
        ctx.fillRect(-2, -16, 4, 2);
        ctx.fillRect(14, -1, 2, 2);
      }
      ctx.fillText(n, 0, 1);
    }
    for (let n = 1; n <= 25; n++) {
      if (n === day) continue;
      ctx.save();
      ctx.translate((((n - 1) % 5) - 2) * 50, (Math.floor((n - 1) / 5) - 2) * 50);
      door(n);
      ctx.restore();
    }
    ctx.translate(x, y);
    box(0, 0, 46, 3, '#d19c43');
    box(0, 0, 44, 2, '#172849');
    ctx.save();
    ctx.clip();
    // 窓の内側から原画をのぞかせる。
    const peek = ease((edge - 1.94) / 0.53);
    ctx.translate(0, 44 * (1 - peek) + 2 + 1.2 * Math.sin(t * 6));
    ctx.rotate(0.08 * Math.sin(t * 5));
    ctx.translate(-24, -24);
    ctx.clip(outline);
    ctx.drawImage(icon, 0, 0, 48, 48);
    ctx.restore();

    // 左の蝶番を軸に扉を開く。90度を越えたら扉の内側を描く。
    const angle = 2.06 * open;
    const face = Math.cos(angle);
    ctx.translate(-22, 0);
    ctx.scale(face, 1);
    ctx.translate(22, 0);
    if (face >= 0) {
      door(day);
    } else {
      box(0, 0, 44, 2, '#7e2432');
      box(0, 0, 38, 1, '#a53841');
    }
    ctx.restore();
    ctx.globalAlpha = 1 - reveal;
    ctx.drawImage(icon, -96, -96, 192, 192);
  }

  bind('.calendar-icon', 5.9, 2.74, calendar);
  bind('.profile-icon', 4.8, 3.2, illuminate);
})();
