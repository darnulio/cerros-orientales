/* Ejemplo de la portada: tres capas reales de la amenaza, combinadas con suma ponderada. */
(async function () {
  const vista = await Mapa.crear(document.getElementById('mapa-portada'), { modo: '3d', orbita: true, etiqueta: 'Ejemplo' });
  Mapa.leyenda(document.getElementById('leyenda-portada'), false);
  const entradas = [...document.querySelectorAll('input[data-capa]')];
  let pendiente = false;
  function actualizar() {
    pendiente = false;
    const pesos = {};
    entradas.forEach(i => { pesos[i.dataset.capa] = Number(i.value); });
    vista.pintar(Modelo.sumaPonderada(pesos));
  }
  entradas.forEach(i => i.addEventListener('input', () => { vista.detenerGiro(); if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } }));
  actualizar();
})();
