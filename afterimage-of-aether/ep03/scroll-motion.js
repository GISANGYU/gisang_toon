// 1~3화 움직이는 칸. 스크립트가 없거나 '움직임 줄이기'를 켠 기기에서는 원래 그림 그대로 보인다.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cl = v => Math.max(0, Math.min(1, v)), part = (t, a, b) => cl((t - a) / (b - a));
  const items = [];
  // 화면에서 칸이 지나간 정도를 부드럽게 따라간다
  const add = (el, goal, draw) => { const it = { el, goal, draw, t: goal(el.getBoundingClientRect(), innerHeight) }; draw(it.t); items.push(it); };

  // 1화: 노란 빛이 종에서 집까지 흘러내리고, 아래 집들이 하나씩 지워진다
  document.querySelectorAll('.chalk').forEach(el => {
    const light = el.querySelector('.light'), gone = [...el.querySelectorAll('.gone')];
    // 빛의 앞끝은 화면 높이의 62% 자리를 따라 내려간다
    add(el, (r, v) => (v * .62 - r.top) / r.height, t => {
      const y = t * 100;
      light.style.maskImage = light.style.webkitMaskImage = `linear-gradient(#000 ${y - 3}%,transparent ${y}%)`;
      gone.forEach((g, i) => {
        const k = part(t, .80 + i * .05, .87 + i * .05) * 130;
        g.style.opacity = k >= 130 ? 0 : 1;
        g.style.maskImage = g.style.webkitMaskImage = `linear-gradient(100deg,transparent ${k - 30}%,#000 ${k}%)`;
      });
    });
  });

  // 2화: 종 안의 빛이 두 번 깜박이고 작아진다
  document.querySelectorAll('.fade-light').forEach(el => {
    const glow = el.querySelector('.glow'), word = el.querySelector('.sfx');
    const key = [[0, 1], [.25, 1], [.36, .3], [.46, .8], [.6, .16], [.7, .5], [.9, .2], [1, .2]];
    add(el, (r, v) => cl((v * .75 - r.top) / (r.height * .85)), t => {
      let i = 1; while (i < key.length - 1 && t > key[i][0]) i++;
      const [a, x] = key[i - 1], [b, y] = key[i], s = x + (y - x) * part(t, a, b);
      glow.style.transform = `scale(${.25 + s * 1.9})`; glow.style.opacity = .3 + s * .7;
      word.style.opacity = part(t, .28, .42);
    });
  });

  let run = false;
  const tick = () => {
    run = false;
    for (const it of items) {
      const g = it.goal(it.el.getBoundingClientRect(), innerHeight), d = g - it.t;
      if (Math.abs(d) < .0008) continue;
      it.t += d * .16; it.draw(it.t); run = true;
    }
    if (run) requestAnimationFrame(tick);
  };
  const wake = () => { if (!run) { run = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);

  // 3화: 튜너가 눈을 깜박일 때 읽는 사람의 화면도 한 번 감겼다 뜬다
  document.querySelectorAll('[data-blink]').forEach(el => {
    const lid = document.createElement('div'); lid.className = 'lids'; lid.setAttribute('aria-hidden', 'true'); lid.innerHTML = '<i></i><i></i>'; document.body.append(lid);
    let last = scrollY, done = false;
    addEventListener('scroll', () => {
      const y = scrollY, down = y > last, top = el.getBoundingClientRect().top; last = y;
      if (top > innerHeight) done = false;
      else if (down && !done && top < innerHeight * .97 && top > -innerHeight * .2) {
        done = true; lid.classList.remove('on'); void lid.offsetWidth; lid.classList.add('on');
      }
    }, { passive: true });
  });
})();
