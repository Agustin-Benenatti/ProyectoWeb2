//js para agregar un boton para mostar u ocultar la contraseña
(function () {
  var estilos = document.createElement('style');
  estilos.textContent =
    '.ver-contrasena { position: relative; display: block; }' +
    '.ver-contrasena input { width: 100%; box-sizing: border-box; padding-right: 86px; }' +
    '.ver-contrasena .btn-ver-contrasena { position: absolute; right: 8px; top: 50%; transform: translateY(-50%);' +
    ' border: none; background: transparent; cursor: pointer; font-size: 13px; color: #1976d2; padding: 4px 6px; }' +
    '.ver-contrasena .btn-ver-contrasena:hover { text-decoration: underline; }';
  document.head.appendChild(estilos);

  function preparar(input) {
    if (input.dataset.verContrasena) return;
    input.dataset.verContrasena = '1';

    // El campo queda envuelto para poder ubicar el botón dentro del mismo.
    var envoltura = document.createElement('span');
    envoltura.className = 'ver-contrasena';
    input.parentNode.insertBefore(envoltura, input);
    envoltura.appendChild(input);

    var boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'btn-ver-contrasena';
    boton.textContent = 'Mostrar';
    boton.setAttribute('aria-label', 'Mostrar contraseña');

    boton.addEventListener('click', function () {
      var visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      boton.textContent = visible ? 'Mostrar' : 'Ocultar';
      boton.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
      input.focus();
    });

    envoltura.appendChild(boton);
  }

  function iniciar() {
    document.querySelectorAll('input[type="password"]').forEach(preparar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
