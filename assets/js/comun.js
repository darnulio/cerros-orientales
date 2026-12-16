(function () {
  const boton = document.querySelector('.boton-menu');
  const menu = document.getElementById('menu');
  if (boton && menu) {
    boton.addEventListener('click', () => {
      const abierto = menu.classList.toggle('abierto');
      boton.setAttribute('aria-expanded', String(abierto));
      boton.textContent = abierto ? 'Cerrar' : 'Menú';
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('abierto')) { menu.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); boton.textContent = 'Menú'; boton.focus(); }
    });
  }

  // Desplazamiento suave. Se apaga para quien pidió reducir el movimiento.
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (!quieto && window.Lenis) {
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.1 });
    window.lenis = lenis;
    if (window.gsap) {
      if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const bucle = t => { lenis.raf(t); requestAnimationFrame(bucle); };
      requestAnimationFrame(bucle);
    }
  }
})();

// Relleno de los deslizadores hasta el valor elegido.
(function () {
  function pintar(i) { const p = (i.value - i.min) / (i.max - i.min) * 100; i.style.setProperty('--lleno', p + '%'); }
  document.addEventListener('input', e => { if (e.target.matches('input[type=range]')) pintar(e.target); });
  const todos = () => document.querySelectorAll('input[type=range]').forEach(pintar);
  todos();
  new MutationObserver(todos).observe(document.body, { childList: true, subtree: true });
})();

// Cada deslizador muestra el peso real que le toca dentro de su grupo (suman 100 %).
(function () {
  function grupo(nombre) {
    const ins = [...document.querySelectorAll(`input[type=range][data-grupo="${nombre}"]`)];
    const total = ins.reduce((a, i) => a + Number(i.value), 0);
    ins.forEach(i => {
      const out = document.querySelector(`output[for="${i.id}"]`);
      if (!out) return;
      const pct = total > 0 ? Number(i.value) / total * 100 : 100 / ins.length;
      out.textContent = (Math.round(pct * 10) / 10).toString().replace('.', ',') + ' %';
    });
  }
  function todos() { new Set([...document.querySelectorAll('input[type=range][data-grupo]')].map(i => i.dataset.grupo)).forEach(grupo); }
  document.addEventListener('input', e => { if (e.target.matches('input[type=range][data-grupo]')) grupo(e.target.dataset.grupo); });
  window.actualizarPorcentajes = todos;
  todos();
})();
