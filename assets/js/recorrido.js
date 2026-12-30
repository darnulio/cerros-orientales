(async function () {
  const el = document.getElementById('mapa-recorrido');
  if (!el) return;
  const vista = await Mapa.crear(el, { modo: '3d', etiqueta: 'Valor' });
  ['dragPan', 'dragRotate', 'touchZoomRotate', 'doubleClickZoom', 'keyboard'].forEach(h => vista.mapa[h].disable());
  // Cada paso muestra una sola capa real como ejemplo; el riesgo del último paso usa solo esas tres capas.
  const A = Modelo.capa('A01'), E = Modelo.capa('E01'), V = Modelo.capa('V07');
  const R = new Float32Array(A.length);
  for (let k = 0; k < R.length; k++) R[k] = Math.cbrt(A[k] * E[k] * V[k]);
  const capas = { A, E, V, R };
  const etiquetas = { A: 'Tipo de combustible', E: 'Densidad poblacional', V: 'Pobreza (IPM)', R: 'Riesgo de ejemplo' };
  const pasos = [...document.querySelectorAll('.paso[data-paso]')];
  let actual = null;
  function activar(paso) {
    const id = paso.dataset.paso;
    if (id === actual) return;
    actual = id;
    pasos.forEach(p => p.classList.toggle('activo', p === paso));
    vista.etiqueta(etiquetas[id]);
    vista.pintar(capas[id], true);
    vista.volar(paso.dataset.vista);
    Mapa.leyenda(document.getElementById('leyenda-recorrido'), id === 'R' ? 'Sin riesgo para personas' : id === 'E');
  }
  activar(pasos[0]);
  if (window.ScrollTrigger) {
    pasos.forEach(p => ScrollTrigger.create({ trigger: p, start: 'top 60%', end: 'bottom 40%', onEnter: () => activar(p), onEnterBack: () => activar(p) }));
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) activar(e.target); }), { rootMargin: '-45% 0px -45% 0px' });
    pasos.forEach(p => io.observe(p));
  }
})();
