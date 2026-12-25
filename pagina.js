const limitar = (x) => Math.min(1, Math.max(0, x));
const suave = (x) => x * x * (3 - 2 * x);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

const escenas = [...document.querySelectorAll('.escena')].map((el) => ({
  el,
  // data-ver="empieza-a-aparecer visible empieza-a-irse desaparece", de 0 a 1 en la escena
  textos: [...el.querySelectorAll('[data-ver]')].map((t) => ({ t, v: t.dataset.ver.split(' ').map(Number) })),
}));
const fotos = [...document.querySelectorAll('figure')];
const marco = document.querySelector('.latidos');
const amanecer = document.querySelector('.amanecer');
const video = document.getElementById('video');
const boton = document.getElementById('tocar');
const textoBoton = document.getElementById('tocar-texto');
const invitacion = textoBoton.textContent;

function pintar() {
  const alto = innerHeight;
  for (const { el, textos } of escenas) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -alto || r.top > 2 * alto) continue;
    const p = limitar(-r.top / (r.height - alto));
    for (const { t, v: [a, b, c, d] } of textos) {
      const entra = suave(limitar((p - a) / (b - a)));
      const sale = suave(limitar((p - c) / (d - c)));
      t.style.opacity = entra * (1 - sale);
      if (!quieto) t.style.transform = `translateY(${(1 - entra) * 28 - sale * 28}px)`;
    }
    if (el.contains(marco)) marco.style.setProperty('--abre', quieto ? 1 : suave(limitar((alto * 0.6 - r.top) / alto)));
    if (el.contains(amanecer)) amanecer.style.setProperty('--abre', limitar((p - 0.56) / 0.24) ** 2);
  }
  for (const f of fotos) {
    const abre = quieto ? 1 : limitar((alto * 0.85 - f.getBoundingClientRect().top) / (alto * 0.65));
    f.style.setProperty('--abre', abre);
    f.classList.toggle('abierta', abre === 1);
  }
}

let pendiente = false;
function pedir() {
  if (pendiente) return;
  pendiente = true;
  requestAnimationFrame(() => { pendiente = false; pintar(); });
}
addEventListener('scroll', pedir, { passive: true });
addEventListener('resize', pedir);
addEventListener('load', pedir);
pintar();

// El navegador solo deja sonar el video después de un toque.
boton.addEventListener('click', () => { video.paused ? video.play().catch(() => {}) : video.pause(); });
const estado = () => {
  marco.classList.toggle('sonando', !video.paused);
  textoBoton.textContent = video.paused ? invitacion : 'Pausar';
};
video.addEventListener('play', estado);
video.addEventListener('pause', estado);
new IntersectionObserver(([e]) => { if (!e.isIntersecting) video.pause(); }).observe(marco);

// Mientras falte un archivo se muestra un aviso en su lugar.
const falta = (el) => { el.parentElement.classList.add('sin-archivo'); pedir(); };
video.addEventListener('error', () => falta(video));
if (video.error) falta(video);
for (const f of fotos) {
  const img = f.querySelector('img');
  img.addEventListener('error', () => falta(img));
  img.addEventListener('load', pedir);
  if (img.complete && !img.naturalWidth) falta(img);
}
