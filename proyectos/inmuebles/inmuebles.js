/* Precio pedido por metro cuadrado en cada distrito, a partir de totales ya calculados. */
(function () {
  "use strict";
  var D = window.INMUEBLES, NS = "http://www.w3.org/2000/svg", MINIMO = 30;
  var COLORES = ["#c9e0d9", "#8fbab0", "#5b9385", "#2c6b5e", "#00463c"], FALTA = "#f4f6f5";
  var NOMBRES = { casa: ["casas", "Casas"], departamento: ["departamentos", "Departamentos"], terreno: ["terrenos", "Terrenos"] };
  var uno = function (id) { return document.getElementById(id); };
  var elegir = uno("distrito"), radios = Array.prototype.slice.call(document.querySelectorAll("input[name=grupo]"));
  var numero = function (n, dec) { return n.toLocaleString("es-BO", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); };

  function crear(etiqueta, atributos, texto) {
    var e = document.createElementNS(NS, etiqueta);
    Object.keys(atributos).forEach(function (k) { e.setAttribute(k, atributos[k]); });
    if (texto) e.textContent = texto;
    return e;
  }
  function html(etiqueta, texto) { var e = document.createElement(etiqueta); if (texto !== undefined) e.textContent = texto; return e; }
  function poner(d) { elegir.value = d; dibujar(); }

  function dibujar() {
    var grupo = radios.filter(function (r) { return r.checked; })[0].value, partes = grupo.split("-");
    var alquiler = partes[1] === "alquiler", datos = D.grupos[grupo], dec = alquiler ? 1 : 0, unidad = alquiler ? " por m² al mes" : " por m²";
    var precio = function (v) { return "US$ " + numero(v, dec); };
    var orden = Object.keys(datos).filter(function (d) { return datos[d][0] >= MINIMO; }).sort(function (a, b) { return datos[b][2] - datos[a][2]; });
    var mayor = orden[0], menor = orden[orden.length - 1], d = elegir.value, f = datos[d] || [0];
    /* Cinco grupos con una cantidad parecida de distritos, del precio más bajo al más alto. */
    var clase = function (x) { return Math.min(4, Math.floor((orden.length - 1 - orden.indexOf(x)) * 5 / orden.length)); };

    uno("titular").textContent = NOMBRES[partes[0]][1] + " en " + partes[1] + ": en el distrito " + mayor + " se piden " + precio(datos[mayor][2]) + unidad + ", " +
      numero(datos[mayor][2] / datos[menor][2], 1) + " veces lo que se pide en el distrito " + menor + ".";

    var svg = crear("svg", { viewBox: "-3 -3 526 " + (D.alto + 6), role: "img", "aria-label": "Mapa por distritos de Santa Cruz de la Sierra. Los más oscuros tienen el precio por metro cuadrado más alto. Los mismos datos están en la lista." });
    D.mapa.forEach(function (m) {
      var hay = orden.indexOf(String(m.d)) >= 0;
      var p = crear("path", { d: m.t, fill: hay ? COLORES[clase(String(m.d))] : FALTA, "class": String(m.d) === d ? "elegido" : "" });
      if (!hay) p.style.stroke = "#b4bebb";
      if (String(m.d) === d) p.style.stroke = "";
      p.addEventListener("click", function () { poner(m.d); });
      if (String(m.d) === d) m.ultimo = p; else svg.appendChild(p);
    });
    D.mapa.forEach(function (m) { if (m.ultimo) { svg.appendChild(m.ultimo); m.ultimo = null; } });
    D.mapa.forEach(function (m) {
      var hay = orden.indexOf(String(m.d)) >= 0;
      svg.appendChild(crear("text", { x: m.c[0], y: m.c[1], fill: hay && clase(String(m.d)) > 2 ? "#fff" : "#16201e" }, String(m.d)));
    });
    uno("plano").replaceChildren(svg);
    uno("leyenda-menor").textContent = precio(datos[menor][2]);
    uno("leyenda-mayor").textContent = precio(datos[mayor][2]);

    var ficha = uno("ficha");
    ficha.replaceChildren(html("h3", "Distrito " + d));
    if (f[0] >= MINIMO) {
      var v = html("p", precio(f[2]) + unidad); v.className = "precio"; ficha.appendChild(v);
      ficha.appendChild(html("p", "Es el precio del medio: la mitad de los avisos pide más y la otra mitad, menos."));
      ficha.appendChild(html("p", "La mitad de los avisos está entre " + precio(f[1]) + " y " + precio(f[3]) + "."));
      ficha.appendChild(html("p", "Respaldo: " + numero(f[0]) + " avisos de " + NOMBRES[partes[0]][0] + " en " + partes[1] + "."));
    } else {
      ficha.appendChild(html("p", "No alcanza para decirlo: hay " + (f[0] === 0 ? "cero avisos" : f[0] === 1 ? "un solo aviso" : f[0] + " avisos") + " y pido al menos " + MINIMO + "."));
    }

    var foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.distrito : null;
    uno("ranking").replaceChildren.apply(uno("ranking"), orden.map(function (x) {
      var li = html("li"), b = html("button"), barra = html("span"), i = html("i");
      b.type = "button"; b.dataset.distrito = x; b.setAttribute("aria-pressed", x === d);
      i.style.width = Math.max(1, 100 * datos[x][2] / datos[mayor][2]) + "%"; barra.appendChild(i);
      b.append(html("span", "Distrito " + x + " "), barra, html("b", numero(datos[x][2], dec)));
      b.addEventListener("click", function () { poner(x); });
      li.appendChild(b); return li;
    }));
    if (foco) { var otra = uno("ranking").querySelector('[data-distrito="' + foco + '"]'); if (otra) otra.focus(); }
    uno("ranking-unidad").textContent = "US$" + unidad + ", precio del medio";

    uno("tabla-titulo").textContent = NOMBRES[partes[0]][1] + " en " + partes[1] + ", US$" + unidad;
    uno("tabla-inmuebles").replaceChildren.apply(uno("tabla-inmuebles"), Array.prototype.map.call(elegir.options, function (o) {
      var tr = html("tr"), th = html("th", o.textContent), c = datos[o.value] || [0]; th.scope = "row"; tr.appendChild(th);
      tr.appendChild(html("td", numero(c[0])));
      [1, 2, 3].forEach(function (k) { tr.appendChild(html("td", c.length > 1 ? numero(c[k], dec) : "—")); });
      return tr;
    }));
  }

  for (var i = 1; i <= 16; i++) elegir.add(new Option("Distrito " + i, i));
  uno("leyenda-colores").append.apply(uno("leyenda-colores"), COLORES.map(function (c) { var x = html("i"); x.style.background = c; return x; }));
  radios.forEach(function (r) { r.addEventListener("change", dibujar); });
  elegir.addEventListener("change", dibujar);
  uno("vivo-inmuebles").hidden = false;
  dibujar();
})();
