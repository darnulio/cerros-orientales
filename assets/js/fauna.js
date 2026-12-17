/* El colibrí de la portada sigue el cursor con calma; las crestas del paisaje se mueven un poco con el scroll. */
(function () {
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ave = document.querySelector('.colibri-volador');
  const portada = document.querySelector('.portada');
  if (ave && portada) {
    const conPuntero = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let x = 0, y = 0, tx = 0, ty = 0, mira = 1, t0 = performance.now();
    const caja = () => portada.getBoundingClientRect();
    const titulo = portada.querySelector('h1');
    function reposo() {
      const b = caja();
      if (conPuntero) { tx = b.width * 0.5; ty = b.height * 0.07; return; }
      // En celular el colibrí se queda justo después de la última palabra del título, sin taparlo.
      const r = document.createRange(); r.selectNodeContents(titulo);
      const lineas = r.getClientRects(), ultima = lineas[lineas.length - 1];
      tx = Math.min(ultima.right - b.left + 46, b.width - 40);
      ty = ultima.top - b.top + ultima.height * 0.45;
    }
    reposo();
    x = tx; y = ty;
    if (quieto) {
      const fijar = () => { reposo(); ave.style.transform = `translate(${tx}px, ${ty}px)`; };
      fijar(); window.addEventListener('resize', fijar);
      if (document.fonts) document.fonts.ready.then(fijar);
      return;
    }
    setTimeout(reposo, 900);
    if (conPuntero) {
      portada.addEventListener('pointermove', e => {
        if (e.target.closest('.tablero')) { reposo(); return; }
        const b = caja();
        tx = e.clientX - b.left + 40; ty = e.clientY - b.top - 60;
      });
      portada.addEventListener('pointerleave', reposo);
    }
    window.addEventListener('resize', reposo);
    if (document.fonts) document.fonts.ready.then(reposo);
    function paso(t) {
      const dx = tx - x;
      x += dx * 0.045; y += (ty - y) * 0.045;
      if (Math.abs(dx) > 2) mira = dx > 0 ? 1 : -1;
      const flota = Math.sin((t - t0) / 420) * 6;
      ave.style.transform = `translate(${x.toFixed(1)}px, ${(y + flota).toFixed(1)}px) scaleX(${mira})`;
      requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }
  if (!quieto && window.gsap && window.ScrollTrigger) {
    document.querySelectorAll('.paisaje .cresta').forEach((c, i) => {
      gsap.fromTo(c, { y: 26 * (3 - i) }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.paisaje', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    });
  }
})();
