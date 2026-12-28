/* Zonas con más letreros: mapa, control de cuántas zonas visitar y ficha. Solo usa totales por zona. */
(function () {
  "use strict";
  var D = window.LETREROS, NS = "http://www.w3.org/2000/svg", W = 1000, H = D.alto;
  var uno = function (id) { return document.getElementById(id); };
  var numero = function (n, dec) { return n.toLocaleString("es-BO", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); };
  var control = uno("zonas"), total = D.letreros.reduce(function (a, b) { return a + b; }, 0);
  /* Zona vista: tiene fotos, o letreros vistos desde fotos de una zona vecina. */
  var visto = function (i) { return D.fotos[i] > 0 || D.letreros[i] > 0; };
  /* De más a menos letreros; con igual cantidad, de norte a sur. */
  var orden = D.letreros.map(function (_, i) { return i; }).filter(visto).sort(function (a, b) { return D.letreros[b] - D.letreros[a] || a - b; });
  var puesto = {}, rects = {}, elegida = orden[0], ancho = W / D.nx, alto = H / D.ny;
  orden.forEach(function (z, i) { puesto[z] = i + 1; });
  var suma = function (n) { return orden.slice(0, n).reduce(function (a, z) { return a + D.letreros[z]; }, 0); };

  function crear(etiqueta, atributos, texto) {
    var e = document.createElementNS(NS, etiqueta);
    Object.keys(atributos).forEach(function (k) { e.setAttribute(k, atributos[k]); });
    if (texto) e.textContent = texto;
    return e;
  }
  function ficha() {
    var z = elegida, hay = visto(z);
    uno("ficha-letreros").replaceChildren.apply(uno("ficha-letreros"), [
      ["h3", hay ? "Zona n.º " + puesto[z] + " de " + numero(orden.length) : "Zona sin fotos"],
      ["p", hay ? numero(D.letreros[z]) + (D.letreros[z] === 1 ? " letrero detectado. " : " letreros detectados. ") + (D.fotos[z] === 0 ? "Se vieron desde zonas vecinas." : D.fotos[z] === 1 ? "Se tomó una foto en la zona." : "Se tomaron " + numero(D.fotos[z]) + " fotos en la zona.") : "Nadie la fotografió desde 2023: no se sabe si tiene letreros."]
    ].map(function (p) { var e = document.createElement(p[0]); e.textContent = p[1]; return e; }));
    marco.setAttribute("x", z % D.nx * ancho); marco.setAttribute("y", Math.floor(z / D.nx) * alto);
  }
  function dibujar() {
    var n = Number(control.value), parte = 100 * suma(n) / total;
    uno("zonas-valor").textContent = numero(n) + " zonas";
    control.setAttribute("aria-valuetext", numero(n) + " zonas");
    uno("titular").textContent = "Con " + numero(n) + " de " + numero(orden.length) + " zonas (" + numero(100 * n / orden.length) + " %) se cubre el " + numero(parte) + " % de los letreros.";
    uno("parte").style.width = parte + "%";
    orden.forEach(function (z, i) { rects[z].setAttribute("fill-opacity", i < n ? .62 : D.letreros[z] ? .13 : 0); });
  }

  var svg = crear("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Mapa del centro de Santa Cruz de la Sierra en zonas de " + D.lado[0] + " metros. Las más oscuras son las que tienen más letreros. Los mismos datos están en la tabla." });
  svg.appendChild(crear("image", { href: "calles.webp", width: W, height: H }));
  D.letreros.forEach(function (_, z) {
    rects[z] = crear("rect", { "class": "zona", x: z % D.nx * ancho, y: Math.floor(z / D.nx) * alto, width: ancho, height: alto, fill: "#00463c", "fill-opacity": 0, stroke: "#fff", "stroke-width": 1, "stroke-opacity": .6 });
    rects[z].addEventListener("click", function () { elegida = z; ficha(); });
    svg.appendChild(rects[z]);
  });
  var marco = crear("rect", { width: ancho, height: alto, fill: "none", stroke: "#c2410c", "stroke-width": 6, "pointer-events": "none" });
  svg.appendChild(marco);
  svg.appendChild(crear("circle", { cx: D.plaza[0], cy: D.plaza[1], r: 8, fill: "#16201e", stroke: "#fff", "stroke-width": 3, "pointer-events": "none" }));
  svg.appendChild(crear("text", { x: D.plaza[0], y: D.plaza[1] - 18, "text-anchor": "middle", "pointer-events": "none" }, "Plaza 24 de Septiembre"));
  uno("plano").appendChild(svg);

  uno("tabla-letreros").replaceChildren.apply(uno("tabla-letreros"), orden.slice(0, 100).map(function (z, i) {
    var tr = document.createElement("tr"), th = document.createElement("th");
    th.scope = "row"; th.textContent = i + 1; tr.appendChild(th);
    [numero(D.letreros[z]), numero(D.fotos[z]), numero(100 * suma(i + 1) / total, 1) + " %"].forEach(function (c) { var td = document.createElement("td"); td.textContent = c; tr.appendChild(td); });
    return tr;
  }));
  control.addEventListener("input", dibujar);
  uno("vivo-letreros").hidden = false;
  dibujar(); ficha();
})();
