// 가까워진 그림만 받는다. 자리는 미리 잡혀 있어 화면이 밀리지 않는다.
const show = el => { el.setAttribute('href', el.dataset.href); el.removeAttribute('data-href'); };
const waiting = document.querySelectorAll('[data-href]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { io.unobserve(e.target); e.target.querySelectorAll('[data-href]').forEach(show); }
  }, { rootMargin: '2500px 0px' });
  new Set([...waiting].map(el => el.ownerSVGElement)).forEach(svg => io.observe(svg));
} else waiting.forEach(show);
// 아래로 읽을 때는 위 막대를 숨기고, 위로 올리면 다시 보여 준다.
const bar = document.querySelector('.bar');
let last = scrollY;
addEventListener('scroll', () => {
  if (Math.abs(scrollY - last) < 8) return;
  bar.classList.toggle('hide', scrollY > last && scrollY > 80);
  last = scrollY;
}, { passive: true });
