/* Archivo de prensa: preguntas ya respondidas y frecuencia mensual de cada tema. Todo se calcula en la página. */
(function () {
  "use strict";
  var D = window.PRENSA, NS = "http://www.w3.org/2000/svg";
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var uno = function (id) { return document.getElementById(id); };
  var tema = uno("tema"), mes = uno("mes"), caja = uno("barras");
  var radios = Array.prototype.slice.call(document.querySelectorAll("input[name=pregunta]"));
  var numero = function (n, dec) { return n.toLocaleString("es-BO", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); };
  var nombreMes = function (i) { var p = D.meses[i].split("-"); return MESES[p[1] - 1] + " de " + p[0]; };
  var actual = function () { return D.temas.filter(function (t) { return t.id === tema.value; })[0]; };
  var tasa = function (t, i) { return 100 * t.notas[i] / D.total[i]; };

  function crear(etiqueta, atributos, texto) {
    var e = document.createElementNS(NS, etiqueta);
    Object.keys(atributos).forEach(function (k) { e.setAttribute(k, atributos[k]); });
    if (texto) e.textContent = texto;
    return e;
  }
  function dibujar() {
    var t = actual(), elegido = Number(mes.value), W = Math.max(280, caja.clientWidth), H = 280, izq = 34, base = H - 28, alto = base - 30;
    var tope = Math.max.apply(null, D.meses.map(function (_, i) { return tasa(t, i); }));
    var paso = tope > 20 ? 10 : tope > 8 ? 5 : 2, max = Math.ceil(tope / paso) * paso, ancho = (W - izq) / D.meses.length;
    var y = function (v) { return base - alto * v / max; };
    var pico = D.meses.reduce(function (a, _, i) { return tasa(t, i) > tasa(t, a) ? i : a; }, 0);
    var svg = crear("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img",
      "aria-label": t.nombre + ": notas de cada 100 notas económicas, por mes. El punto más alto es " + nombreMes(pico) + ", con " + numero(tasa(t, pico), 1) + "." });
    for (var v = 0; v <= max; v += paso) {
      svg.appendChild(crear("line", { x1: izq, x2: W, y1: y(v), y2: y(v), "class": v ? "rejilla" : "eje" }));
      svg.appendChild(crear("text", { x: izq - 8, y: y(v) + 4, "text-anchor": "end" }, numero(v)));
    }
    D.meses.forEach(function (m, i) {
      svg.appendChild(crear("rect", { x: izq + i * ancho + 1, width: Math.max(2, ancho - 2), y: y(tasa(t, i)), height: base - y(tasa(t, i)), "class": "barra" + (i === elegido ? " elegida" : "") }));
      if (m.slice(5) === "01") svg.appendChild(crear("text", { x: izq + i * ancho, y: H - 8 }, m.slice(0, 4)));
    });
    var x = izq + (elegido + .5) * ancho, lado = x > W - 24 ? "end" : x < izq + 24 ? "start" : "middle";
    svg.appendChild(crear("text", { x: x, y: y(tasa(t, elegido)) - 8, "text-anchor": lado, "class": "valor" }, numero(tasa(t, elegido), 1)));
    caja.replaceChildren(svg);

    mes.setAttribute("aria-valuetext", nombreMes(elegido));
    uno("mes-valor").textContent = nombreMes(elegido);
    var frase = nombreMes(elegido);
    uno("lectura").textContent = frase.charAt(0).toUpperCase() + frase.slice(1) + ": " + numero(tasa(t, elegido), 1) + " de cada 100 notas económicas (" +
      numero(t.notas[elegido]) + " de " + numero(D.total[elegido]) + ")." + (D.meses[elegido] === "2024-11" ? " Ese mes se leyeron muchas menos notas: tómalo con cautela." : "");
    uno("tabla-prensa").replaceChildren.apply(uno("tabla-prensa"), D.meses.map(function (_, i) {
      var tr = document.createElement("tr"), th = document.createElement("th");
      th.scope = "row"; th.textContent = nombreMes(i); tr.appendChild(th);
      [numero(t.notas[i]), numero(D.total[i]), numero(tasa(t, i), 1)].forEach(function (c) { var td = document.createElement("td"); td.textContent = c; tr.appendChild(td); });
      return tr;
    }));
    uno("tabla-titulo").textContent = t.nombre + ", por mes";
  }
  function responder() {
    radios.forEach(function (r) { uno("r-" + r.value).hidden = !r.checked; });
  }

  D.temas.forEach(function (t) { tema.add(new Option(t.nombre, t.id)); });
  mes.max = D.meses.length - 1;
  function ubicar(r) {
    if (!r.dataset.tema) return;
    tema.value = r.dataset.tema;
    mes.value = D.meses.indexOf(r.dataset.mes);
  }
  radios.forEach(function (r) {
    r.addEventListener("change", function (e) {
      responder();
      /* Al abrir un enlace compartido, el tema y el mes vienen en la dirección y no se tocan. */
      if (e.isTrusted) { ubicar(r); dibujar(); }
    });
  });
  tema.addEventListener("change", dibujar);
  mes.addEventListener("input", dibujar);
  caja.addEventListener("click", function (e) {
    var r = caja.getBoundingClientRect(), izq = 34;
    var i = Math.floor((e.clientX - r.left - izq) / ((r.width - izq) / D.meses.length));
    mes.value = Math.max(0, Math.min(D.meses.length - 1, i));
    dibujar();
  });
  var ancho = 0;
  window.addEventListener("resize", function () { if (caja.clientWidth !== ancho) { ancho = caja.clientWidth; dibujar(); } });

  uno("elegir").hidden = false;
  uno("frecuencia").hidden = false;
  ubicar(radios.filter(function (r) { return r.checked; })[0]);
  responder();
  dibujar();
})();
