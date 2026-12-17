// Paginado liviano para las listas de tarjetas de los historiales.
// Se marca el título de la sección con data-paginar="<selector de la tarjeta>"
// y, si hay más tarjetas que data-por (por defecto 5), se agregan los
// controles "Anterior / Siguiente" con el contador "Mostrando X–Y de N".
(function () {
  function paginar(titulo) {
    var selector = titulo.getAttribute('data-paginar');
    var porPagina = Number(titulo.getAttribute('data-por')) || 5;

    // Las tarjetas son los hermanos que siguen al título.
    var tarjetas = [];
    var actual = titulo.nextElementSibling;
    while (actual && actual.matches(selector)) {
      tarjetas.push(actual);
      actual = actual.nextElementSibling;
    }
    if (tarjetas.length <= porPagina) return;

    var pagina = 1;
    var totalPaginas = Math.ceil(tarjetas.length / porPagina);

    var nav = document.createElement('div');
    nav.className = 'paginacion-tarjetas';
    tarjetas[tarjetas.length - 1].insertAdjacentElement('afterend', nav);

    function pintar() {
      var desde = (pagina - 1) * porPagina;
      var hasta = Math.min(desde + porPagina, tarjetas.length);
      tarjetas.forEach(function (tarjeta, indice) {
        tarjeta.style.display = (indice >= desde && indice < hasta) ? '' : 'none';
      });
      nav.innerHTML =
        '<span class="pag-info">Mostrando ' + (desde + 1) + '\u2013' + hasta + ' de ' + tarjetas.length + '</span>' +
        '<button type="button" class="pag-btn" data-acc="anterior"' + (pagina === 1 ? ' disabled' : '') + '>Anterior</button>' +
        '<span class="pag-info">P\u00e1gina ' + pagina + ' de ' + totalPaginas + '</span>' +
        '<button type="button" class="pag-btn" data-acc="siguiente"' + (pagina === totalPaginas ? ' disabled' : '') + '>Siguiente</button>';
    }

    nav.addEventListener('click', function (evento) {
      var boton = evento.target.closest('[data-acc]');
      if (!boton || boton.disabled) return;
      pagina += boton.getAttribute('data-acc') === 'siguiente' ? 1 : -1;
      pintar();
    });

    pintar();
  }

  function iniciar() {
    document.querySelectorAll('[data-paginar]').forEach(paginar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
