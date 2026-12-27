/* De la planilla al tablero: cascada, barras por producto y serie mensual. */
(function () {
  "use strict";
  var T = window.Tablero;
  var $ = function (id) { return document.getElementById(id); };
  if (!T || !$("vivo")) return;

  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var COLOR = { inicial: "#6b7774", volumen: "#008370", precio: "#d9552f", aparte: "#b4bebb", final: "#6b7774" };
  var SITUACION = {
    descompuesto: "Precio y volumen", no_comparable: "Sin valor por kilo comparable",
    otros_productos: "Mezcla de productos", sin_desglose: "Sin desglose de producto",
    aparece: "Sin ventas en el período base", desaparece: "Sin ventas en el período final",
    sin_peso: "Sin peso registrado"
  };
  /* Nombres para mostrar; los datos conservan el de la fuente. */
  var VISIBLE = {
    "Alcohol Etílico": "Alcohol etílico",
    "Antimonio Metálico y Óxidos de Antimonio": "Antimonio metálico y óxidos de antimonio",
    "Café sin Tostar": "Café sin tostar",
    "Carne de la Especie Bovina": "Carne bovina",
    "Cueros y Manufacturas de Cuero": "Cueros y manufacturas de cuero",
    "Estaño Metálico": "Estaño metálico",
    "Fabricación de muebles de Madera": "Muebles de madera",
    "Gas Natural": "Gas natural",
    "Habas Secas": "Habas secas",
    "Joyería de Oro": "Joyería de oro",
    "Leche en Polvo y Fluida": "Leche en polvo y fluida",
    "Maderas y Manufacturas de Madera": "Maderas y manufacturas de madera",
    "Maníes": "Maní",
    "Mineral de Estaño": "Mineral de estaño",
    "Mineral de Plata": "Mineral de plata",
    "Mineral de Plomo": "Mineral de plomo",
    "Mineral de Zinc": "Mineral de zinc",
    "Oro Metálico": "Oro metálico",
    "Otros Productos": "Otros productos",
    "Plata Metálica": "Plata metálica",
    "Productos Derivados de Girasol": "Derivados de girasol",
    "Productos Derivados de Soya": "Derivados de soya",
    "Semillas de Sésamo(ajonjolí)": "Semillas de sésamo (ajonjolí)",
    "Semillas y Habas de Soya": "Semillas y habas de soya",
    "Sulfato de Bario Natural": "Sulfato de bario natural",
    "Urea Granulada": "Urea granulada"
  };
  function visible(n) { return VISIBLE[n] || n; }
  function enFrase(n) { var v = visible(n); return v.charAt(0).toLowerCase() + v.slice(1); }
  var POR_NOMBRE = {};
  T.productos.forEach(function (p) { POR_NOMBRE[p.nombre] = p; });
  var estado = { c: 0, producto: "", mes: null };
  T.comparaciones.forEach(function (c, i) { if (c.id === "2020→2021") estado.c = i; });

  /* Formato: punto de miles y coma decimal. */
  function num(n, dec) {
    var p = Math.abs(n).toFixed(dec || 0).split(".");
    var cero = !/[1-9]/.test(p.join(""));
    return (n < 0 && !cero ? "−" : "") + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (p[1] ? "," + p[1] : "");
  }
  /* Millones enteros, con las mitades hacia arriba en valor absoluto. */
  function millon(x) { return (x < 0 ? -1 : 1) * Math.floor(Math.abs(x) + 0.5); }
  function entero(x) { return num(x, 0); }
  function signo(x) { return (x > 0 ? "+" : "") + entero(x); }
  /* Con un decimal cuando el redondeo a entero borraría la cifra. */
  function monto(x) { return num(x, Math.abs(x) < 10 && x !== 0 ? 1 : 0); }
  function conSigno(x) { return (x >= 0.05 ? "+" : "") + monto(x); }
  /* «Aparte» es la diferencia: las partes mostradas suman el cambio mostrado. */
  function cifras(c) {
    var cambio = millon(c.cambio), volumen = millon(c.volumen), precio = millon(c.precio);
    return { inicial: millon(c.inicial), final: millon(c.final), cambio: cambio, volumen: volumen,
      precio: precio, aparte: cambio - volumen - precio };
  }
  function titular(c) {
    var n = cifras(c), parcial = c.meses < 12;
    var cabeza = (parcial ? "Entre enero y septiembre de " : "En ") + c.anio + ", las exportaciones " +
      (n.cambio >= 0 ? "crecieron " : "cayeron ") + entero(Math.abs(n.cambio)) + " millones de US$" +
      (parcial ? " frente al mismo período de " + (c.anio - 1) : "") + ": ";
    var s = n.cambio >= 0 ? 1 : -1;
    if ([n.volumen, n.precio, n.aparte].every(function (x) { return x * s >= 0; })) {
      return cabeza + entero(Math.abs(n.volumen)) + " por volumen, " + entero(Math.abs(n.precio)) +
        " por precio y " + entero(Math.abs(n.aparte)) + " que no se pueden separar";
    }
    var accion = function (x) { return (x >= 0 ? "sumó " : "restó ") + entero(Math.abs(x)); };
    return cabeza + "el volumen " + accion(n.volumen) + ", el precio " + accion(n.precio) +
      " y lo que no se puede separar " + accion(n.aparte);
  }
  function motivo(situacion) {
    return situacion === "no_comparable" ? "su valor por kilo no es comparable" : SITUACION[situacion].toLowerCase();
  }
  function periodo(c, base) {
    var anio = c.anio - (base ? 1 : 0);
    return (c.meses < 12 ? "ene-sep " : "") + anio + (T.preliminares.indexOf(anio) >= 0 ? " (p)" : "");
  }
  function mesLargo(i) {
    var anio = +T.periodos[i].slice(-4);
    return T.periodos[i] + (T.preliminares.indexOf(anio) >= 0 ? " (p)" : "");
  }

  function el(etiqueta, atributos, texto) {
    var svg = /^(svg|g|path|line|rect|circle|text)$/.test(etiqueta);
    var n = svg ? document.createElementNS("http://www.w3.org/2000/svg", etiqueta) : document.createElement(etiqueta);
    for (var k in atributos || {}) n.setAttribute(k, atributos[k]);
    if (texto !== undefined) n.textContent = texto;
    return n;
  }
  /* Marcas del eje: paso redondo que da como mucho «cuantas» divisiones. */
  function escala(tope, cuantas) {
    var bruto = (tope || 1) / cuantas, base = Math.pow(10, Math.floor(Math.log(bruto) / Math.LN10));
    var paso = [1, 2, 2.5, 5, 10].map(function (m) { return m * base; }).filter(function (p) { return p >= bruto; })[0];
    var marcas = [];
    for (var k = 0; k * paso < (tope || 1) + paso * 0.999; k++) marcas.push(k * paso);
    var dec = 0;
    while (dec < 4 && Math.abs(paso * Math.pow(10, dec) - Math.round(paso * Math.pow(10, dec))) > 1e-9) dec++;
    return { marcas: marcas, max: marcas[marcas.length - 1], dec: dec };
  }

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
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") ocultar(); });

  /* Gráfico 1: cascada desde cero */
  function cascada() {
    var caja = $("cascada");
    caja.textContent = "";
    if (!caja.clientWidth) return;
    var c = T.comparaciones[estado.c], n = cifras(c);
    var aparte = c.cambio - c.volumen - c.precio;
    var pasos = [
      { clave: "inicial", nombre: periodo(c, true), de: 0, a: c.inicial, texto: entero(n.inicial) },
      { clave: "volumen", nombre: "Volumen", de: c.inicial, a: c.inicial + c.volumen, texto: signo(n.volumen) },
      { clave: "precio", nombre: "Precio", de: c.inicial + c.volumen, a: c.inicial + c.volumen + c.precio, texto: signo(n.precio) },
      { clave: "aparte", nombre: "Sin separar", de: c.final - aparte, a: c.final, texto: signo(n.aparte) },
      { clave: "final", nombre: periodo(c, false), de: 0, a: c.final, texto: entero(n.final) }
    ];
    var W = caja.clientWidth, H = 340, iz = 58, de = 4, ar = 24, ab = 30;
    var e = escala(Math.max.apply(null, pasos.map(function (p) { return Math.max(p.de, p.a); })), 5);
    var tramo = (W - iz - de) / pasos.length, ancho = Math.min(96, tramo * 0.6);
    var y = function (v) { return ar + (1 - v / e.max) * (H - ar - ab); };
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "group",
      "aria-label": "Cascada de " + periodo(c, true) + " a " + periodo(c, false) + ", en millones de US$" });
    e.marcas.forEach(function (v) {
      svg.appendChild(el("line", { x1: iz, x2: W - de, y1: y(v), y2: y(v), "class": v ? "rejilla" : "eje" }));
      svg.appendChild(el("text", { x: iz - 8, y: y(v) + 4, "text-anchor": "end", "class": "tic" }, entero(v)));
    });
    pasos.forEach(function (p, i) {
      var x = iz + tramo * i + (tramo - ancho) / 2;
      var arriba = y(Math.max(p.de, p.a)), alto = Math.max(1, Math.abs(y(p.de) - y(p.a)));
      var g = el("g", { "class": "paso-barra", tabindex: "0", role: "img", "data-paso": p.clave, "data-texto": p.texto,
        "aria-label": p.nombre + ": " + p.texto + " millones de US$" });
      g.appendChild(el("rect", { x: iz + tramo * i + 2, y: ar, width: tramo - 4, height: H - ar - ab, "class": "zona" }));
      g.appendChild(el("rect", { x: x, y: arriba, width: ancho, height: alto, rx: 3, fill: COLOR[p.clave], "class": "bloque-barra" }));
      g.appendChild(el("text", { x: x + ancho / 2, y: arriba - 8, "text-anchor": "middle", "class": "fuerte" }, p.texto));
      g.appendChild(el("text", { x: x + ancho / 2, y: H - 8, "text-anchor": "middle" }, p.nombre));
      function ver() {
        var r = svg.getBoundingClientRect();
        mostrar(r.left + x + ancho / 2, r.top + arriba, p.nombre, [p.texto + " millones de US$"]);
      }
      ["pointerenter", "pointerdown", "focus"].forEach(function (t) { g.addEventListener(t, ver); });
      g.addEventListener("pointerleave", ocultar);
      g.addEventListener("blur", ocultar);
      svg.appendChild(g);
      if (i < pasos.length - 1) {
        var hasta = y(i === 3 ? c.final : p.a);
        svg.appendChild(el("line", { x1: x + ancho, x2: x + tramo, y1: hasta, y2: hasta, "class": "enlace-barra" }));
      }
    });
    caja.appendChild(svg);
  }

  /* Gráfico 2: diez productos con mayor cambio, precio y volumen en una sola escala */
  function diez() {
    return T.comparaciones[estado.c].productos
      .filter(function (f) { return POR_NOMBRE[f[0]]; })
      .sort(function (a, b) { return Math.abs(b[2]) - Math.abs(a[2]); })
      .slice(0, 10);
  }
  function barras() {
    var caja = $("barras"), filas = diez();
    caja.textContent = "";
    var todos = [0];
    filas.forEach(function (f) { if (f[1] === "descompuesto") todos.push(f[3], f[4]); });
    var min = Math.min.apply(null, todos), max = Math.max.apply(null, todos), rango = max - min || 1;
    var cero = -min / rango * 100;
    var cabeza = el("div", { "class": "fila-b cabeza-b", "aria-hidden": "true" });
    cabeza.appendChild(el("span", {}, "Producto"));
    [["precio", "Precio"], ["volumen", "Volumen"]].forEach(function (m) {
      var s = el("span");
      s.appendChild(el("i", { "class": m[0] }));
      s.appendChild(document.createTextNode(m[1]));
      cabeza.appendChild(s);
    });
    caja.appendChild(cabeza);
    filas.forEach(function (f) {
      var separa = f[1] === "descompuesto";
      var b = el("button", { type: "button", "class": "fila-b", "data-producto": f[0],
        "aria-pressed": String(f[0] === estado.producto) });
      b.appendChild(el("span", { "class": "nombre" }, visible(f[0])));
      if (separa) {
        [["precio", f[3]], ["volumen", f[4]]].forEach(function (m) {
          var celda = el("span", { "class": "medida", "data-medida": m[0] });
          var pista = el("span", { "class": "pista-b" });
          var ancho = Math.abs(m[1]) / rango * 100;
          pista.appendChild(el("span", { "class": "barra " + m[0] + (m[1] < 0 ? " negativa" : " positiva"),
            style: "left:" + (m[1] < 0 ? cero - ancho : cero) + "%;width:" + ancho + "%" }));
          pista.appendChild(el("span", { "class": "cero", style: "left:" + cero + "%" }));
          celda.appendChild(pista);
          celda.appendChild(el("span", { "class": "solo-lector" }, ", " + m[0] + " "));
          celda.appendChild(el("span", { "class": "cifra-b" }, conSigno(m[1])));
          b.appendChild(celda);
        });
        b.appendChild(el("span", { "class": "solo-lector" }, " millones de US$"));
      } else {
        b.appendChild(el("span", { "class": "solo-lector" }, ": "));
        b.appendChild(el("span", { "class": "no-separa" }, "No se separa: " + motivo(f[1]) + ". Cambio " + conSigno(f[2])));
      }
      b.addEventListener("click", function () { elegir(f[0]); });
      caja.appendChild(b);
    });
  }

  /* Gráfico 3: valor mensual y valor por kilo, uno sobre otro, mismo eje de tiempo */
  var MARGEN = { iz: 62, de: 8, ar: 8, ab: 24 };
  function lineaMensual(caja, datos, alto, rotulo) {
    var c = T.comparaciones[estado.c], W = caja.clientWidth, H = alto, n = datos.length;
    var tramo = (W - MARGEN.iz - MARGEN.de) / n;
    var x = function (i) { return MARGEN.iz + (i + 0.5) * tramo; };
    var e = escala(Math.max.apply(null, datos.map(function (v) { return v || 0; })), 4);
    var y = function (v) { return MARGEN.ar + (1 - v / e.max) * (H - MARGEN.ar - MARGEN.ab); };
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": rotulo });
    [c.anio - 1, c.anio].forEach(function (anio) {
      var i = T.periodos.indexOf("ene-" + anio);
      svg.appendChild(el("rect", { x: MARGEN.iz + i * tramo, y: MARGEN.ar, width: c.meses * tramo - 1,
        height: H - MARGEN.ar - MARGEN.ab, "class": "franja" }));
    });
    e.marcas.forEach(function (v) {
      svg.appendChild(el("line", { x1: MARGEN.iz, x2: W - MARGEN.de, y1: y(v), y2: y(v), "class": v ? "rejilla" : "eje" }));
      svg.appendChild(el("text", { x: MARGEN.iz - 8, y: y(v) + 4, "text-anchor": "end" }, num(v, e.dec)));
    });
    T.periodos.forEach(function (p, i) {
      if (p.indexOf("ene-") !== 0) return;
      var anio = +p.slice(-4);
      svg.appendChild(el("text", { x: MARGEN.iz + i * tramo, y: H - 6, "class": "tic-anio" },
        anio + (T.preliminares.indexOf(anio) >= 0 ? " (p)" : "")));
    });
    var d = "";
    datos.forEach(function (v, i) {
      if (v === null) return;
      var sigue = i > 0 && datos[i - 1] !== null;
      d += (sigue ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1);
      /* Un mes suelto, sin vecinos, no dibuja línea: se marca con un punto. */
      if (!sigue && (i === n - 1 || datos[i + 1] === null)) svg.appendChild(el("circle", { cx: x(i), cy: y(v), r: 2.5, "class": "punto-mes" }));
    });
    svg.appendChild(el("path", { d: d, "class": "linea-mes" }));
    var cursor = el("line", { y1: MARGEN.ar, y2: H - MARGEN.ab, "class": "cursor-mes", visibility: "hidden" });
    svg.appendChild(cursor);
    function desde(ev) {
      var i = Math.floor((ev.clientX - svg.getBoundingClientRect().left - MARGEN.iz) / tramo);
      if (i >= 0 && i < n) verMes(i);
    }
    svg.addEventListener("pointermove", desde);
    svg.addEventListener("pointerdown", desde);
    svg.addEventListener("pointerleave", sinMes);
    caja.appendChild(svg);
    return { cursor: cursor, x: x, svg: svg };
  }
  var trazos = [];
  function unitarioTexto(v) {
    return v === null ? "sin dato" : num(v, v >= 1000 ? 0 : v >= 10 ? 1 : v >= 1 ? 2 : 3);
  }
  function verMes(i) {
    var p = POR_NOMBRE[estado.producto];
    estado.mes = i;
    trazos.forEach(function (t) {
      t.cursor.setAttribute("x1", t.x(i));
      t.cursor.setAttribute("x2", t.x(i));
      t.cursor.setAttribute("visibility", "visible");
    });
    var filas = ["Valor: " + num(p.valor[i], 1) + " millones de US$",
      p.comparable ? "Valor por kilo: " + (p.unitario[i] === null ? "sin ventas" : unitarioTexto(p.unitario[i]) + " US$")
        : "Sin valor por kilo comparable"];
    var r = trazos[0].svg.getBoundingClientRect();
    mostrar(r.left + trazos[0].x(i), r.top + 40, visible(p.nombre) + " · " + mesLargo(i), filas);
  }
  function sinMes() {
    ocultar();
    trazos.forEach(function (t) { t.cursor.setAttribute("visibility", "hidden"); });
  }
  function serie() {
    var p = POR_NOMBRE[estado.producto];
    var arriba = $("serie-valor"), abajo = $("serie-unitario"), aviso = $("sin-unitario");
    arriba.textContent = "";
    abajo.textContent = "";
    trazos = [];
    $("titulo-serie").textContent = visible(p.nombre) + ", mes a mes";
    $("serie").setAttribute("aria-label", "Meses de " + enFrase(p.nombre) + ". Flechas para recorrerlos.");
    aviso.hidden = p.comparable;
    aviso.textContent = p.comparable ? "" : "No se muestra su valor por kilo. El " + num(p.atipico * 100, 1) +
      " % de su valor viene de registros con un valor por kilo más de 5 veces superior al habitual, o inferior a su quinta parte.";
    if (!arriba.clientWidth) return;
    trazos.push(lineaMensual(arriba, p.valor, 210, "Valor mensual de " + enFrase(p.nombre) + ", en millones de US$"));
    if (p.comparable) trazos.push(lineaMensual(abajo, p.unitario, 190, "Valor por kilo mensual de " + enFrase(p.nombre) + ", en US$"));
  }

  function tablas() {
    var c = T.comparaciones[estado.c], p = POR_NOMBRE[estado.producto];
    var cuerpo = $("tabla-cambio");
    cuerpo.textContent = "";
    $("leyenda-cambio").textContent = "Cambio de " + periodo(c, true) + " a " + periodo(c, false) + ", en millones de US$";
    c.productos.forEach(function (f) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, visible(f[0])));
      [SITUACION[f[1]], num(f[2], 1), f[3] === null ? "—" : num(f[3], 1), f[4] === null ? "—" : num(f[4], 1)]
        .forEach(function (v) { tr.appendChild(el("td", {}, v)); });
      cuerpo.appendChild(tr);
    });
    var meses = $("tabla-mensual");
    meses.textContent = "";
    $("leyenda-mensual").textContent = visible(p.nombre) + ", por mes";
    T.periodos.forEach(function (x, i) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, mesLargo(i)));
      tr.appendChild(el("td", {}, num(p.valor[i], 1)));
      tr.appendChild(el("td", {}, p.comparable ? (p.unitario[i] === null ? "—" : unitarioTexto(p.unitario[i])) : "no comparable"));
      meses.appendChild(tr);
    });
  }

  function encabezado() {
    var c = T.comparaciones[estado.c];
    $("titular").textContent = titular(c);
    $("nota-titular").textContent = c.preliminar ? "Cifras preliminares." : "";
    $("comparacion").value = estado.c;
    $("producto").value = estado.producto;
  }
  function pintar() {
    ocultar();
    encabezado();
    cascada();
    barras();
    serie();
    tablas();
  }
  function elegir(nombre) {
    estado.producto = nombre;
    estado.mes = null;
    var teniaFoco = $("barras").contains(document.activeElement);
    pintar();
    if (teniaFoco) {
      var b = $("barras").querySelector('[data-producto="' + nombre + '"]');
      if (b) b.focus({ preventScroll: true });
    }
  }

  T.comparaciones.forEach(function (c, i) {
    $("comparacion").appendChild(el("option", { value: i }, c.id + (c.preliminar ? " (p)" : "")));
  });
  T.productos.slice().sort(function (a, b) { return visible(a.nombre).localeCompare(visible(b.nombre), "es"); })
    .forEach(function (p) { $("producto").appendChild(el("option", { value: p.nombre }, visible(p.nombre))); });
  $("comparacion").addEventListener("change", function (e) {
    estado.c = +e.target.value;
    estado.producto = diez()[0][0];
    pintar();
  });
  $("producto").addEventListener("change", function (e) { elegir(e.target.value); });
  $("serie").addEventListener("keydown", function (e) {
    var n = T.periodos.length, i = estado.mes === null ? n - 1 : estado.mes;
    var a = { ArrowLeft: estado.mes === null ? n - 1 : i - 1, ArrowRight: estado.mes === null ? 0 : i + 1, Home: 0, End: n - 1 }[e.key];
    if (a === undefined || !trazos.length) return;
    e.preventDefault();
    verMes(Math.min(n - 1, Math.max(0, a)));
  });
  $("serie").addEventListener("blur", sinMes);

  /* Los gráficos se redibujan al cambiar el ancho; ocultos (celular) miden cero. */
  var ancho = 0;
  window.addEventListener("resize", function () {
    var w = $("cascada").clientWidth;
    if (w !== ancho) { ancho = w; ocultar(); cascada(); serie(); }
  });

  /* Desde aquí se reemplazan las imágenes por la versión interactiva (pantallas anchas). */
  document.documentElement.classList.add("con-graficos");
  estado.producto = diez()[0][0];
  pintar();
  ancho = $("cascada").clientWidth;
})();
