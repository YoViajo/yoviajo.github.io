/* Muestra una respuesta grabada a la vez. Sin JavaScript se ven las ocho. */
(function () {
  "use strict";
  var radios = Array.prototype.slice.call(document.querySelectorAll("input[name=pregunta]"));
  function responder() {
    radios.forEach(function (r) { document.getElementById("r-" + r.value).hidden = !r.checked; });
  }
  radios.forEach(function (r) { r.addEventListener("change", responder); });
  document.getElementById("elegir").hidden = false;
  responder();
})();
