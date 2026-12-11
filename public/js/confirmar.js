// Modal de confirmación y avisos propio del sistema.
// Reemplaza los diálogos nativos del navegador (confirm/alert), que muestran
// "localhost:3000" en el título y no combinan con la interfaz.
//
// Uso en las vistas:
//   form(onsubmit="return confirmarEnvio(this, '¿Estás seguro?')")
//   button(onclick="return confirmarEnvio(this.form, '¿Estás seguro?')")
//   script: mostrarAviso('Mensaje informativo');

(function () {
  var estilo = [
    '#modalSistema { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);',
    '  display: none; align-items: center; justify-content: center; z-index: 9999; padding: 16px; }',
    '#modalSistema.activo { display: flex; }',
    '#modalSistema .modal-caja { background: #fff; border-radius: 12px; max-width: 440px; width: 100%;',
    '  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25); overflow: hidden; font-family: inherit; }',
    '#modalSistema .modal-titulo { padding: 16px 20px 0; font-size: 17px; font-weight: 700; color: #0d47a1; }',
    '#modalSistema .modal-mensaje { padding: 12px 20px 18px; font-size: 14px; color: #37474f;',
    '  white-space: pre-line; line-height: 1.5; }',
    '#modalSistema .modal-acciones { display: flex; gap: 10px; justify-content: flex-end;',
    '  padding: 0 20px 18px; }',
    '#modalSistema .modal-boton { border: none; border-radius: 6px; padding: 9px 18px;',
    '  font-size: 14px; font-weight: 600; cursor: pointer; }',
    '#modalSistema .modal-cancelar { background: #eceff1; color: #455a64; }',
    '#modalSistema .modal-cancelar:hover { background: #cfd8dc; }',
    '#modalSistema .modal-confirmar { background: #1976d2; color: #fff; }',
    '#modalSistema .modal-confirmar:hover { background: #115293; }',
    '#modalSistema .modal-confirmar.rojo { background: #d32f2f; }',
    '#modalSistema .modal-confirmar.rojo:hover { background: #9a2222; }',
  ].join('\n');

  var alConfirmar = null;

  function asegurarModal() {
    if (document.getElementById('modalSistema')) return;

    var hoja = document.createElement('style');
    hoja.textContent = estilo;
    document.head.appendChild(hoja);

    var contenedor = document.createElement('div');
    contenedor.id = 'modalSistema';
    contenedor.innerHTML =
      '<div class="modal-caja" role="dialog" aria-modal="true">' +
      '  <div class="modal-titulo"></div>' +
      '  <div class="modal-mensaje"></div>' +
      '  <div class="modal-acciones">' +
      '    <button type="button" class="modal-boton modal-cancelar">Cancelar</button>' +
      '    <button type="button" class="modal-boton modal-confirmar">Confirmar</button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(contenedor);

    contenedor.querySelector('.modal-cancelar').addEventListener('click', cerrar);
    contenedor.querySelector('.modal-confirmar').addEventListener('click', function () {
      var accion = alConfirmar;
      cerrar();
      if (accion) accion();
    });
    contenedor.addEventListener('click', function (e) {
      if (e.target === contenedor) cerrar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') cerrar();
    });
  }

  function cerrar() {
    alConfirmar = null;
    var contenedor = document.getElementById('modalSistema');
    if (contenedor) contenedor.classList.remove('activo');
  }

  function mostrar(opciones) {
    asegurarModal();
    var contenedor = document.getElementById('modalSistema');
    contenedor.querySelector('.modal-titulo').textContent = opciones.titulo || 'Aviso';
    contenedor.querySelector('.modal-mensaje').textContent = opciones.mensaje || '';

    var cancelar = contenedor.querySelector('.modal-cancelar');
    cancelar.style.display = opciones.unSoloBoton ? 'none' : '';

    var confirmar = contenedor.querySelector('.modal-confirmar');
    confirmar.textContent = opciones.textoConfirmar || (opciones.unSoloBoton ? 'Aceptar' : 'Confirmar');
    confirmar.classList.toggle('rojo', !!opciones.peligroso);

    alConfirmar = opciones.alConfirmar || null;
    contenedor.classList.add('activo');
  }

  // Confirmación antes de enviar un formulario. Siempre devuelve false: el
  // envío real lo dispara el botón "Confirmar" del modal.
  window.confirmarEnvio = function (form, mensaje, opciones) {
    if (!form) return false;
    if (form.dataset.confirmado === 'true') {
      delete form.dataset.confirmado;
      return true;
    }

    opciones = opciones || {};
    mostrar({
      titulo: opciones.titulo || 'Confirmar acción',
      mensaje: mensaje || '¿Estás seguro?',
      textoConfirmar: opciones.textoConfirmar,
      peligroso: opciones.peligroso,
      alConfirmar: function () {
        form.dataset.confirmado = 'true';
        if (typeof form.requestSubmit === 'function') {
          form.requestSubmit();
        } else {
          form.submit();
        }
      },
    });
    return false;
  };

  // Aviso con un solo botón (reemplaza alert()).
  window.mostrarAviso = function (mensaje, opciones) {
    opciones = opciones || {};
    mostrar({
      titulo: opciones.titulo || 'Aviso',
      mensaje: mensaje,
      unSoloBoton: true,
    });
  };
})();
