/* Formulario de consulta. Con RECEPTOR vacío, la consulta se prepara como correo en el equipo de quien escribe. */
(function () {
  "use strict";
  var RECEPTOR = "https://script.google.com/macros/s/AKfycbw8uWd6veMo0k2OBRYTvYMkNS4nzVtQMJhs8IN07Pn7KgukDZ8bcnd_pxRCf1vO7j6anQ/exec";
  var CORREO = "earmijo.prof@gmail.com";
  var ASUNTO = "Consulta desde tu portafolio";
  var MINIMO = 3000, ESPERA = 15000;
  var inicio = Date.now(), enviando = false, textoActual = "";

  var caja = document.querySelector(".consulta");
  if (!caja) return;
  var uno = function (s) { return caja.querySelector(s); };
  var form = uno("form"), boton = uno("[type=submit]");
  var consulta = form.elements.consulta, medio = form.elements.medio, nombre = form.elements.nombre;
  var estado = uno(".consulta-estado"), mensaje = estado.firstElementChild;
  var acciones = uno(".consulta-acciones"), abrir = uno(".consulta-abrir"), copia = uno(".consulta-texto-copia");
  var copiarCorreo = uno(".consulta-copiar-correo"), aviso = uno(".consulta-aviso");

  /* Página de origen, relativa a la raíz del sitio: todas las páginas se llaman index.html. */
  var ruta = location.pathname.match(/(?:proyectos\/[^\/]+|portafolio|sobre-mi|contacto)\/(?:index\.html)?$/);
  var pagina = ruta ? ruta[0].replace(/\/$/, "/index.html") : "index.html";

  function marcar(campo, error) {
    document.getElementById(campo.id + "-error").textContent = error;
    if (error) campo.setAttribute("aria-invalid", "true"); else campo.removeAttribute("aria-invalid");
  }
  function errorMedio(v) {
    if (!v) return "Deja tu correo o tu celular.";
    var correo = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(v);
    return correo || v.replace(/\D/g, "").length >= 7 ? "" : "Escribe un correo completo o un celular de 7 dígitos o más.";
  }
  function limpiar() {
    mensaje.textContent = "";
    estado.removeAttribute("tabindex");
    acciones.hidden = true;
    abrir.hidden = false;
    copia.hidden = true;
    uno(".consulta-copiar").textContent = "Copiar texto";
  }
  function decir(texto, conAcciones) {
    mensaje.textContent = texto;
    acciones.hidden = !conAcciones;
    estado.setAttribute("tabindex", "-1");
    estado.focus();
  }
  function enlaceCorreo(datos) {
    textoActual = datos.consulta + "\n\nCómo responderme: " + datos.contacto +
      (datos.nombre ? "\nNombre: " + datos.nombre : "") + "\nPágina: " + datos.pagina;
    abrir.href = "mailto:" + CORREO + "?subject=" + encodeURIComponent(ASUNTO) +
      "&body=" + encodeURIComponent(textoActual.replace(/\r?\n/g, "\r\n"));
  }
  function fallo() { decir("No se envió la consulta. Lo que escribiste sigue aquí.", true); }

  function enviar(datos) {
    enviando = true;
    boton.disabled = true;
    boton.textContent = "Enviando…";
    var listo = function () {
      enviando = false;
      boton.disabled = false;
      boton.textContent = "Enviar consulta";
    };
    setTimeout(function () {
      var corte = new AbortController();
      var reloj = setTimeout(function () { corte.abort(); }, ESPERA);
      datos.ms = Date.now() - inicio;
      fetch(RECEPTOR, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(datos),
        redirect: "follow",
        signal: corte.signal
      }).then(function (r) {
        if (!r.ok) throw new Error("estado " + r.status);
        return r.json();
      }).then(function (r) {
        if (!r || r.ok !== true) throw new Error("rechazada");
        clearTimeout(reloj);
        listo();
        form.reset();
        decir("Consulta enviada. Te respondo por el medio que dejaste.", false);
      }).catch(function () {
        clearTimeout(reloj);
        listo();
        fallo();
      });
    }, Math.max(0, MINIMO + 100 - (Date.now() - inicio)));
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (enviando) return;
    limpiar();
    var datos = {
      consulta: consulta.value.trim(), contacto: medio.value.trim(), nombre: nombre.value.trim(),
      pagina: pagina, trampa: form.elements.referencia_interna.value
    };
    var errores = [[consulta, datos.consulta ? "" : "Escribe tu consulta."], [medio, errorMedio(datos.contacto)]];
    errores.forEach(function (x) { marcar(x[0], x[1]); });
    var primero = errores.filter(function (x) { return x[1]; })[0];
    if (primero) { primero[0].focus(); return; }
    enlaceCorreo(datos);
    if (datos.trampa) { fallo(); return; }
    if (RECEPTOR) { enviar(datos); return; }
    abrir.click();
    decir("Tu consulta está lista en tu correo: falta que presiones Enviar. Si no se abrió, copia el texto y escríbeme a earmijo.prof@gmail.com.", true);
    abrir.hidden = true;
  });

  form.addEventListener("input", function (e) {
    if (e.target.getAttribute("aria-invalid")) marcar(e.target, "");
  });

  /* Portapapeles, con la alternativa antigua para navegadores que no lo permiten. */
  function copiar(texto, bien, mal) {
    var antiguo = function () {
      var area = document.createElement("textarea"), hecho = false, foco = document.activeElement;
      area.value = texto;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
      document.body.appendChild(area);
      area.select();
      try { hecho = document.execCommand("copy"); } catch (err) { hecho = false; }
      area.remove();
      if (foco) foco.focus();
      if (hecho) bien(); else mal();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(bien, antiguo);
    else antiguo();
  }
  uno(".consulta-copiar").addEventListener("click", function () {
    var b = this;
    copiar(textoActual, function () { b.textContent = "Texto copiado"; }, function () {
      copia.value = textoActual;
      copia.hidden = false;
      copia.select();
      mensaje.textContent = "No se pudo copiar. Selecciona el texto y cópialo.";
    });
  });
  copiarCorreo.addEventListener("click", function () {
    copiar(CORREO, function () { aviso.textContent = "Correo copiado."; },
      function () { aviso.textContent = "No se pudo copiar. Selecciona la dirección y cópiala."; });
  });

  form.hidden = false;
  copiarCorreo.hidden = false;
})();
