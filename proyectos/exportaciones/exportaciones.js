/* Visualización: exportaciones de Bolivia, por producto y destino. */
(function () {
  "use strict";
  var D = window.Exportaciones;
  var $ = function (id) { return document.getElementById(id); };
  if (!D || !$("vivo")) return;

  var SEIS = ["Gas natural", "Oro", "Zinc", "Derivados de soya", "Mineral de plata", "Estaño metálico"];
  var COLORES = ["#008370", "#d9552f"];
  var GRIS = "#9aa5a2";
  var ULTIMO = D.anios.length - 1;
  var estado = { i: 0, color: ["Gas natural", "Oro"], unidad: "usd", destino: "", escena: 0 };

  /* Formato: punto de miles y coma decimal, también en cifras de cuatro dígitos. */
  function num(n, dec) {
    var p = Math.abs(n).toFixed(dec || 0).split(".");
    return (n < 0 ? "−" : "") + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (p[1] ? "," + p[1] : "");
  }
  function millones(v) { return num(v, v > 0 && v < 10 ? 1 : 0); }
  function pct(x) { return (x > 0 && x < 0.0005 ? "<0,1" : num(x * 100, 1)) + "\u00a0%"; }
  function anio(i) { return D.anios[i] + (D.anios[i] === D.preliminar ? " (p)" : ""); }
  function el(etiqueta, atributos, texto) {
    var svg = /^(svg|g|path|line|rect|circle|text)$/.test(etiqueta);
    var n = svg ? document.createElementNS("http://www.w3.org/2000/svg", etiqueta) : document.createElement(etiqueta);
    for (var k in atributos || {}) n.setAttribute(k, atributos[k]);
    if (texto !== undefined) n.textContent = texto;
    return n;
  }

  /* Cálculos */
  function parte(producto, i) { return D.productos[producto][i] / D.total[i]; }
  function destinos(producto, i) {
    var lista = D.paises.map(function (p) {
      var serie = producto ? p.productos[producto] : p.total;
      return { nombre: p.nombre, valor: serie ? serie[i] || 0 : 0 };
    }).filter(function (x) { return x.valor > 0; });
    return lista.sort(function (a, b) { return b.valor - a.valor; });
  }
  function principal(i) {
    return Object.keys(D.productos).sort(function (a, b) { return D.productos[b][i] - D.productos[a][i]; })[0];
  }
  function valorPais(nombre, i) {
    return D.paises.filter(function (p) { return p.nombre === nombre; })[0].total[i] || 0;
  }
  function barrasDe(producto, i) {
    var base = producto ? D.productos[producto][i] : D.total[i];
    var lista = destinos(producto, i).slice(0, 8);
    var resto = base - lista.reduce(function (s, x) { return s + x.valor; }, 0);
    if (resto > 0.005) lista.push({ nombre: "Resto", valor: resto, resto: true });
    return { base: base, lista: lista };
  }

  var y13 = D.anios.indexOf(2013), y21 = D.anios.indexOf(2021);
  function vecinos(i) { return (valorPais("Brasil", i) + valorPais("Argentina", i)) / D.total[i]; }
  var ESCENAS = [
    { i: y13, titulo: "La mitad era gas",
      texto: "En 2013, el gas natural era el " + pct(parte("Gas natural", y13)) + " de lo que Bolivia exportaba." },
    { i: y21, titulo: "El oro lo superó",
      texto: "En 2021, el gas bajó al " + pct(parte("Gas natural", y21)) + " y el oro llegó al " + pct(parte("Oro", y21)) +
        ". El total fue parecido al de 2013, pero los productos que lo sostenían eran otros." },
    { i: y21, titulo: "También cambió el comprador",
      texto: "Brasil y Argentina compraban el " + pct(vecinos(y13)) + " en 2013 y el " + pct(vecinos(y21)) +
        " en 2021. India pasó de casi nada al " + pct(valorPais("India", y21) / D.total[y21]) + "." }
  ];

  /* Globo de información */
  var globo = el("div", { "class": "globo", role: "status" });
  globo.hidden = true;
  document.body.appendChild(globo);
  function mostrar(x, y, titulo, filas) {
    globo.textContent = "";
    globo.appendChild(el("strong", {}, titulo));
    filas.forEach(function (f) { globo.appendChild(el("span", {}, f)); });
    globo.hidden = false;
    var ancho = document.documentElement.clientWidth;
    var izq = Math.min(Math.max(8, x - globo.offsetWidth / 2), ancho - globo.offsetWidth - 8);
    var arriba = y - globo.offsetHeight - 12;
    if (arriba < 8) arriba = y + 16;
    globo.style.left = (izq + window.scrollX) + "px";
    globo.style.top = (arriba + window.scrollY) + "px";
  }
  function ocultar() { globo.hidden = true; }
  /* Con el foco dentro del gráfico, el puntero en reposo no cambia ni cierra el globo: al enfocar, la página
     puede desplazarse y dejar otra marca bajo el cursor. Solo un movimiento real lo cambia, y al salir
     el puntero vuelve el globo de la marca enfocada. */
  function conFoco(grafico) { return grafico.contains(document.activeElement); }
  function porPuntero(marca, grafico, ver) {
    marca.verGlobo = ver;
    marca.addEventListener("pointerenter", function () { if (!conFoco(grafico)) ver(); });
    marca.addEventListener("pointermove", function () { if (conFoco(grafico)) ver(); });
  }
  function alSalir(zona, grafico) {
    zona.addEventListener("pointerleave", function () {
      if (!conFoco(grafico)) ocultar();
      else if (!globo.hidden && document.activeElement.verGlobo) document.activeElement.verGlobo();
    });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") ocultar(); });

  /* Indicadores del año */
  function cifras() {
    var i = estado.i, prod = principal(i), dest = destinos("", i)[0];
    var caja = $("cifras");
    caja.textContent = "";
    [["total", "Total exportado en " + anio(i), num(D.total[i]), "millones de US$"],
      ["producto", "Producto principal", prod, pct(parte(prod, i)) + " del total"],
      ["destino", "Destino principal", dest.nombre, pct(dest.valor / D.total[i]) + " del total"]].forEach(function (d) {
      var c = el("div", { "class": "cifra", "data-cifra": d[0] });
      c.appendChild(el("dt", {}, d[1]));
      c.appendChild(el("dd", {}, d[2]));
      c.appendChild(el("dd", { "class": "nota" }, d[3]));
      caja.appendChild(c);
    });
  }

  function sinDetalle() {
    var i = estado.i;
    $("sin-detalle").textContent = "Sin detalle de producto en " + anio(i) + ": " + millones(D.sinDetalle[i]) +
      " millones de US$ (" + pct(D.sinDetalle[i] / D.total[i]) + " del total).";
  }

  /* Gráfico 1: líneas por producto */
  var foco = null; /* año con el foco del teclado dentro del gráfico */
  function lineas() {
    var caja = $("grafico-lineas");
    var teniaFoco = caja.contains(document.activeElement);
    caja.textContent = "";
    if (!caja.clientWidth) return;
    var esPct = estado.unidad === "pct";
    var W = caja.clientWidth, H = 380, izq = 46, de = 154, ar = 28, ab = 34;
    var valor = function (p, i) { return esPct ? parte(p, i) * 100 : D.productos[p][i]; };
    var tope = 0;
    SEIS.forEach(function (p) { D.anios.forEach(function (a, i) { tope = Math.max(tope, valor(p, i)); }); });
    var pasos = esPct ? [5, 10, 20, 25] : [500, 1000, 2000, 2500, 5000];
    var paso = pasos.filter(function (p) { return tope / p <= 6; })[0];
    var max = Math.ceil(tope / paso) * paso;
    /* La columna del primer año empieza donde acaban los números del eje. */
    var tramo = (W - izq - de) / (ULTIMO + 0.5), iz = izq + tramo / 2;
    var x = function (i) { return iz + i * tramo; };
    var y = function (v) { return ar + (1 - v / max) * (H - ar - ab); };
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "group",
      "aria-label": "Exportaciones por producto, " + D.anios[0] + " a " + anio(ULTIMO) + ", en " + (esPct ? "porcentaje del total" : "millones de US$") + ". Flechas para recorrer los años; Entrar para elegir uno." });

    svg.appendChild(el("rect", { x: x(estado.i) - tramo / 2, y: ar, width: tramo, height: H - ar - ab, "class": "marca-anio" }));
    for (var v = 0; v <= max; v += paso) {
      svg.appendChild(el("line", { x1: izq, x2: x(ULTIMO), y1: y(v), y2: y(v), "class": v ? "rejilla" : "eje" }));
      svg.appendChild(el("text", { x: izq - 6, y: y(v) + 4, "text-anchor": "end", "class": "tic" }, num(v)));
    }
    svg.appendChild(el("text", { x: 0, y: 13, "class": "unidad" }, esPct ? "% del total" : "Millones de US$"));
    D.anios.forEach(function (a, i) {
      svg.appendChild(el("text", { x: x(i), y: H - ab + 22, "text-anchor": "middle", "class": "tic-anio" + (i === estado.i ? " elegido" : "") }, anio(i)));
    });
    svg.appendChild(el("line", { x1: x(estado.i), x2: x(estado.i), y1: ar, y2: H - ab, "class": "guia" }));

    var orden = SEIS.slice().sort(function (a, b) { return estado.color.indexOf(a) - estado.color.indexOf(b); });
    var rotulos = [];
    orden.forEach(function (p) { /* las grises (índice -1) se dibujan primero, debajo */
      var c = estado.color.indexOf(p), color = c < 0 ? GRIS : COLORES[c];
      var d = D.anios.map(function (a, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(valor(p, i)).toFixed(1); }).join("");
      svg.appendChild(el("path", { d: d, "class": "serie", stroke: color, "data-producto": p }));
      if (c >= 0) svg.appendChild(el("circle", { cx: x(estado.i), cy: y(valor(p, estado.i)), r: 4, fill: color, "class": "punto-serie" }));
      rotulos.push({ p: p, color: color, fuerte: c >= 0, y0: y(valor(p, ULTIMO)) });
    });
    /* Separación de los nombres al final de las líneas, con una guía hasta su línea. */
    rotulos.sort(function (a, b) { return a.y0 - b.y0; });
    var sep = 19, piso = H - ab;
    rotulos.forEach(function (r, k) { r.y = k ? Math.max(r.y0, rotulos[k - 1].y + sep) : Math.max(r.y0, ar); });
    for (var k = rotulos.length - 1; k >= 0; k--) {
      rotulos[k].y = Math.min(rotulos[k].y, k === rotulos.length - 1 ? piso : rotulos[k + 1].y - sep);
    }
    rotulos.forEach(function (r) {
      var x0 = x(ULTIMO);
      svg.appendChild(el("path", { d: "M" + x0 + " " + r.y0 + "L" + (x0 + 18) + " " + r.y + "h10", "class": "guia-rotulo", stroke: r.color }));
      svg.appendChild(el("text", { x: x0 + 32, y: r.y + 4.5, "class": "rotulo" + (r.fuerte ? " fuerte" : ""), "data-rotulo": r.p }, r.p));
    });

    D.anios.forEach(function (a, i) {
      var filas = SEIS.map(function (p) { return p + ": " + millones(D.productos[p][i]) + " · " + pct(parte(p, i)); });
      var titulo = anio(i) + " (millones de US$ y % del total)";
      var g = el("g", { "class": "columna", role: "button", tabindex: i === (foco === null ? estado.i : foco) ? "0" : "-1",
        "data-anio": a, "aria-pressed": String(i === estado.i), "aria-label": "Elegir " + anio(i) + ". " + filas.join("; ") });
      g.appendChild(el("rect", { x: x(i) - tramo / 2, y: ar, width: tramo, height: H - ar }));
      function ver() {
        var r = svg.getBoundingClientRect();
        mostrar(r.left + x(i), r.top + ar + 40, titulo, filas);
      }
      porPuntero(g, svg, ver);
      g.addEventListener("focus", function () { foco = i; ver(); });
      g.addEventListener("blur", ocultar);
      g.addEventListener("click", function () { elegirAnio(i); });
      g.addEventListener("keydown", function (e) {
        var n = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: ULTIMO }[e.key];
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegirAnio(i); return; }
        if (n === undefined) return;
        e.preventDefault();
        n = Math.min(ULTIMO, Math.max(0, n));
        var destino = svg.querySelector('[data-anio="' + D.anios[n] + '"]');
        g.setAttribute("tabindex", "-1");
        destino.setAttribute("tabindex", "0");
        destino.focus();
      });
      svg.appendChild(g);
    });
    alSalir(svg, svg);
    caja.appendChild(svg);
    if (teniaFoco) svg.querySelector('[data-anio="' + D.anios[foco === null ? estado.i : foco] + '"]').focus({ preventScroll: true });
  }

  /* Gráfico 2: destinos */
  function barras() {
    var i = estado.i, prod = estado.destino, datos = barrasDe(prod, i);
    var nombre = prod || "Todas las exportaciones";
    var c = estado.color.indexOf(prod);
    var color = !prod ? "#4f5b58" : c < 0 ? "#737f7c" : COLORES[c];
    var max = Math.max.apply(null, datos.lista.map(function (x) { return x.valor; }));
    $("titulo-destinos").textContent = "Destinos en " + anio(i) + ": " + (prod ? prod.toLowerCase() : "todas las exportaciones");
    var caja = $("grafico-destinos"), cuerpo = $("tabla-destinos");
    caja.textContent = "";
    cuerpo.textContent = "";
    datos.lista.forEach(function (x) {
      var texto = millones(x.valor), parteTexto = pct(x.valor / datos.base);
      var filas = [texto + " millones de US$", parteTexto + " de " + (prod ? "lo exportado en " + prod.toLowerCase() : "lo exportado")];
      var li = el("li", { tabindex: "0", "data-destino": x.nombre, "data-valor": x.valor, "class": x.resto ? "resto" : "",
        "aria-label": x.nombre + ": " + filas.join(", ") });
      li.appendChild(el("span", { "class": "nombre" }, x.nombre));
      var pista = el("span", { "class": "pista-d" });
      pista.appendChild(el("span", { "class": "barra", style: "width:" + (x.valor / max * 100) + "%;background:" + (x.resto ? "#b4bebb" : color) }));
      li.appendChild(pista);
      li.appendChild(el("span", { "class": "valor" }, texto));
      function ver() {
        var r = pista.getBoundingClientRect();
        mostrar(r.left + Math.max(20, r.width * x.valor / max / 2), r.top + r.height / 2 - 6, x.nombre + " · " + anio(i), filas);
      }
      porPuntero(li, caja, ver);
      li.addEventListener("focus", ver);
      alSalir(li, caja);
      li.addEventListener("blur", ocultar);
      caja.appendChild(li);
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, x.nombre));
      tr.appendChild(el("td", {}, texto));
      tr.appendChild(el("td", {}, parteTexto));
      cuerpo.appendChild(tr);
    });
    $("leyenda-tabla-destinos").textContent = nombre + " por destino, " + anio(i);
  }

  function tablaProductos() {
    var cuerpo = $("tabla-productos");
    D.anios.forEach(function (a, i) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, anio(i)));
      SEIS.forEach(function (p) { tr.appendChild(el("td", {}, millones(D.productos[p][i]) + " (" + pct(parte(p, i)) + ")")); });
      var otros = Object.keys(D.productos).filter(function (p) { return SEIS.indexOf(p) < 0; })
        .reduce(function (s, p) { return s + D.productos[p][i]; }, 0);
      [otros, D.sinDetalle[i]].forEach(function (v) { tr.appendChild(el("td", {}, millones(v) + " (" + pct(v / D.total[i]) + ")")); });
      tr.appendChild(el("td", {}, num(D.total[i])));
      cuerpo.appendChild(tr);
    });
  }

  /* Controles y visita */
  function controles() {
    var rango = $("anio");
    rango.value = estado.i;
    rango.setAttribute("aria-valuetext", anio(estado.i));
    $("anio-valor").textContent = anio(estado.i);
    $("anio-antes").setAttribute("aria-disabled", String(estado.i === 0));
    $("anio-despues").setAttribute("aria-disabled", String(estado.i === ULTIMO));
    [0, 1].forEach(function (c) {
      var s = $("color-" + c);
      s.value = estado.color[c];
      Array.prototype.forEach.call(s.options, function (o) { o.disabled = o.value === estado.color[1 - c]; });
    });
    document.querySelector('input[name="unidad"][value="' + estado.unidad + '"]').checked = true;
    $("destino").value = estado.destino;
  }

  function visita() {
    var activa = estado.escena >= 0;
    $("escena").hidden = !activa;
    $("visita-volver").hidden = activa;
    if (!activa) return;
    var e = ESCENAS[estado.escena];
    $("escena-paso").textContent = "Visita guiada · " + (estado.escena + 1) + " de " + ESCENAS.length;
    $("escena-titulo").textContent = e.titulo;
    $("escena-texto").textContent = e.texto;
    $("escena-anterior").setAttribute("aria-disabled", String(estado.escena === 0));
    $("escena-siguiente").setAttribute("aria-disabled", String(estado.escena === ESCENAS.length - 1));
  }

  function pintar() {
    ocultar();
    controles();
    visita();
    cifras();
    lineas();
    sinDetalle();
    barras();
  }

  function irA(n) {
    if (n < 0 || n >= ESCENAS.length) return;
    estado = { i: ESCENAS[n].i, color: ["Gas natural", "Oro"], unidad: "pct", destino: "", escena: n };
    foco = null;
    pintar();
  }
  /* Cualquier cambio propio termina la visita, para que su texto no contradiga los gráficos. */
  function propio(cambio) {
    estado.escena = -1;
    cambio();
    pintar();
  }
  function elegirAnio(i) {
    if (i < 0 || i > ULTIMO) return;
    propio(function () { estado.i = i; foco = i; });
  }

  [0, 1].forEach(function (c) {
    SEIS.forEach(function (p) { $("color-" + c).appendChild(el("option", { value: p }, p)); });
    $("color-" + c).addEventListener("change", function (e) { propio(function () { estado.color[c] = e.target.value; }); });
  });
  SEIS.forEach(function (p) { $("destino").appendChild(el("option", { value: p }, p)); });
  $("destino").addEventListener("change", function (e) { propio(function () { estado.destino = e.target.value; }); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="unidad"]'), function (r) {
    r.addEventListener("change", function () { propio(function () { estado.unidad = r.value; }); });
  });
  $("anio").max = ULTIMO;
  $("anio").addEventListener("input", function (e) { elegirAnio(+e.target.value); });
  $("anio-antes").addEventListener("click", function () { elegirAnio(estado.i - 1); });
  $("anio-despues").addEventListener("click", function () { elegirAnio(estado.i + 1); });
  $("escena-anterior").addEventListener("click", function () { irA(estado.escena - 1); });
  $("escena-siguiente").addEventListener("click", function () { irA(estado.escena + 1); });
  $("visita-salir").addEventListener("click", function () {
    estado.escena = -1;
    visita();
    $("visita-volver").focus();
  });
  $("visita-volver").addEventListener("click", function () { irA(0); $("visita-salir").focus(); });

  var ancho = 0;
  window.addEventListener("resize", function () {
    var w = $("grafico-lineas").clientWidth;
    if (w !== ancho) { ancho = w; ocultar(); lineas(); }
  });

  /* Desde aquí se reemplazan las imágenes por la versión interactiva (en pantallas anchas). */
  document.documentElement.classList.add("con-graficos");
  tablaProductos();
  irA(0);
  ancho = $("grafico-lineas").clientWidth;
})();
