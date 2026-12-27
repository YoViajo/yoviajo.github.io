/* Guarda en la dirección los filtros que elige quien visita, para poder compartir la misma vista.
   Solo lee valores que existen en los controles de la demostración; nunca incluye el formulario de consulta. */
(function () {
  "use strict";
  var controles = Array.prototype.filter.call(
    document.querySelectorAll(".demo select, .demo input[type=radio], .demo input[type=range]"),
    function (c) { return !c.closest(".consulta") && (c.id || c.name); });
  if (!controles.length) return;
  var clave = function (c) { return (c.type === "radio" ? c.name : c.id).replace(/^(v|filtro)-/, ""); };
  var iniciales = {};

  function valores() {
    var v = {};
    controles.forEach(function (c) { if (c.type !== "radio" || c.checked) v[clave(c)] = c.value; });
    return v;
  }
  function escribir(limpiar) {
    var q = new URLSearchParams(location.search), v = valores();
    Object.keys(v).forEach(function (k) {
      if (limpiar || v[k] === iniciales[k]) q.delete(k); else q.set(k, v[k]);
    });
    var texto = q.toString();
    try { history.replaceState(null, "", location.pathname + (texto ? "?" + texto : "") + location.hash); }
    catch (e) { /* Al abrir el archivo sin servidor, algunos navegadores no dejan cambiar la dirección; la vista funciona igual. */ }
  }
  function avisar(c, tipo) { c.dispatchEvent(new Event(tipo, { bubbles: true })); }
  function leer() {
    var q = new URLSearchParams(location.search);
    controles.forEach(function (c) {
      var valor = q.get(clave(c));
      if (valor === null) return;
      if (c.type === "radio") {
        if (c.value !== valor || c.checked) return;
        c.checked = true;
        avisar(c, "change");
      } else if (c.type === "range") {
        if (!/^\d+$/.test(valor) || valor === c.value) return;
        c.value = valor;
        avisar(c, "input");
      } else {
        var existe = Array.prototype.some.call(c.options, function (o) { return o.value === valor; });
        if (!existe || valor === c.value) return;
        c.value = valor;
        avisar(c, "change");
      }
    });
  }
  function empezar() {
    iniciales = valores();
    leer();
    var esControl = function (e) { return controles.indexOf(e.target) >= 0; };
    document.addEventListener("change", function (e) { if (esControl(e)) escribir(false); });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".demo")) return;
      var visita = !!e.target.closest(".visita button, #visita-volver");
      setTimeout(function () { escribir(visita); }, 0);
    }, true); /* En captura: algunos gráficos se vuelven a dibujar y quitan el elemento pulsado. */
  }

  /* El relieve termina de cargar después que la página: se espera su aviso. */
  var caja = document.getElementById("lienzo") ? document.querySelector(".demo") : null;
  if (!caja) { empezar(); return; }
  var lista = function () { return document.querySelector('[data-listo="interactiva"]'); };
  if (lista()) { empezar(); return; }
  var vigia = new MutationObserver(function () { if (lista()) { vigia.disconnect(); empezar(); } });
  vigia.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-listo"] });
})();
