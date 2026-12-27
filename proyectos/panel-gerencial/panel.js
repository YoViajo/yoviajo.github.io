/* Demostración: tablero gerencial. */
(function () {
  "use strict";
  var A = window.Aurora, F = A.fmt, el = A.el;
  var UMBRAL = 0.9;
  var region = "", orden = "cumplimiento";
  var $ = function (id) { return document.getElementById(id); };

  A.regiones.forEach(function (r) { $("filtro-region").appendChild(el("option", { value: r }, r)); });

  function titular(r) {
    if (region) {
      var requieren = r.vendedores.filter(function (v) { return v.venta * A.habilesMes / A.habilesCorte / v.meta < UMBRAL; }).length;
      var cola = requieren === 0 ? "nadie requiere atención" : requieren === 1 ? "1 vendedor requiere atención" : requieren + " vendedores requieren atención";
      return "Al ritmo actual, la región " + region + " cerraría con el " + F.pct(r.cumplimiento) + " de su meta; " + cola;
    }
    var brechas = A.regiones.map(function (n) { return { n: n, b: Math.max(0, -A.resumen(n).brecha) }; })
      .sort(function (a, b) { return b.b - a.b; });
    var total = brechas.reduce(function (s, x) { return s + x.b; }, 0);
    var inicio = "Al ritmo actual, el mes cerraría con el " + F.pct(r.cumplimiento) + " de la meta";
    if (r.cumplimiento >= 1) return inicio;
    /* Solo si, con lo que le falta a esa región, el cierre proyectado superaría la meta. */
    if (r.proyeccion + brechas[0].b > r.meta) return inicio + "; sin el atraso de la región " + brechas[0].n + ", la superaría";
    return inicio + "; la región " + brechas[0].n + (brechas[0].b > total / 2 ? " explica la mayor parte de la brecha" : " tiene la mayor brecha");
  }

  function cifras(r) {
    var datos = [
      ["venta", "Ventas acumuladas", F.bs(r.venta), "Del 1 al " + A.corte + " de " + F.mes(A.mes)],
      ["meta", "Meta del mes", F.bs(r.meta), A.habilesMes + " días hábiles"],
      ["proyeccion", "Proyección de cierre", F.bs(r.proyeccion), F.pct(r.cumplimiento) + " de la meta"],
      ["brecha", r.brecha < 0 ? "Brecha proyectada" : "Excedente proyectado", F.bs(Math.abs(r.brecha)), r.brecha < 0 ? "Por debajo de la meta" : "Por encima de la meta"]
    ];
    var caja = $("cifras");
    caja.textContent = "";
    datos.forEach(function (d) {
      var c = el("div", { "class": "cifra" + (d[0] === "brecha" && r.brecha < 0 ? " alerta" : ""), "data-cifra": d[0], "data-valor": Math.round(d[0] === "brecha" ? r.brecha : r[d[0]]) });
      c.appendChild(el("dt", {}, d[1]));
      c.appendChild(el("dd", {}, d[2]));
      c.appendChild(el("dd", { "class": "nota" }, d[3]));
      caja.appendChild(c);
    });
  }

  function series(r) {
    var dias = [], acumulado = 0;
    var base = A.calendario.length - A.corte;
    for (var d = 1; d <= A.diasMes; d++) {
      var fila = { dia: d, ritmo: r.meta * A.habilesHasta(d) / A.habilesMes };
      if (d <= A.corte) {
        r.vendedores.forEach(function (v) { acumulado += v.diario[base + d - 1]; });
        fila.real = acumulado;
      }
      if (d >= A.corte) fila.proy = r.venta + r.venta / A.habilesCorte * (A.habilesHasta(d) - A.habilesCorte);
      dias.push(fila);
    }
    return dias;
  }

  /* El eje dice «millones de Bs»: las cifras del gráfico van sin unidad. */
  function millones(n, dec) { return F.num(n / 1e6, dec); }

  function linea(r) {
    var caja = $("grafico-linea");
    caja.textContent = "";
    var datos = series(r);
    var W = Math.max(280, caja.clientWidth), H = 320, iz = 58, de = 12, ar = 46, ab = 42;
    var tope = Math.max(r.meta, r.proyeccion) * 1.06;
    var paso = [50000, 100000, 200000, 500000, 1000000, 2000000].filter(function (p) { return tope / p <= 5; })[0];
    var max = Math.ceil(tope / paso) * paso;
    var x = function (d) { return iz + (d - 1) / (A.diasMes - 1) * (W - iz - de); };
    var y = function (v) { return ar + (1 - v / max) * (H - ar - ab); };
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", tabindex: "0",
      "aria-label": "Ventas acumuladas reales " + F.bs(r.venta) + " al día " + A.corte + ", proyección " + F.bs(r.proyeccion) + " contra una meta de " + F.bs(r.meta) + ". Usa las flechas para recorrer los días.", "data-info": "" });
    for (var v = 0; v <= max; v += paso) {
      svg.appendChild(el("line", { x1: iz, x2: W - de, y1: y(v), y2: y(v), "class": v ? "rejilla" : "eje" }));
      svg.appendChild(el("text", { x: iz - 8, y: y(v) + 4, "text-anchor": "end" }, v ? millones(v, paso < 1e5 ? 2 : paso < 1e6 ? 1 : 0) : "0"));
    }
    [1, 6, 12, A.corte, 24, 30].forEach(function (d) {
      svg.appendChild(el("text", { x: x(d), y: H - ab + 18, "text-anchor": d === 30 ? "end" : "middle" }, String(d)));
    });
    svg.appendChild(el("text", { x: (iz + W - de) / 2, y: H - 6, "text-anchor": "middle", "class": "titulo-x" }, "Día de " + F.mes(A.mes)));
    var medio = ar + (H - ar - ab) / 2;
    svg.appendChild(el("text", { x: 14, y: medio, "text-anchor": "middle", transform: "rotate(-90 14 " + medio + ")", "class": "titulo-y" }, "Millones de Bs"));
    function trazo(campo, clase) {
      var p = datos.filter(function (f) { return f[campo] !== undefined; })
        .map(function (f, i) { return (i ? "L" : "M") + x(f.dia).toFixed(1) + " " + y(f[campo]).toFixed(1); }).join("");
      svg.appendChild(el("path", { d: p, "class": clase }));
    }
    trazo("ritmo", "l-meta");
    trazo("proy", "l-proy");
    trazo("real", "l-real");
    svg.appendChild(el("circle", { cx: x(A.corte), cy: y(r.venta), r: 5, "class": "punto" }));
    svg.appendChild(el("circle", { cx: x(30), cy: y(r.proyeccion), r: 5, "class": "punto hueco" }));
    svg.appendChild(el("circle", { cx: x(30), cy: y(r.meta), r: 4, "class": "punto gris" }));
    /* Etiquetas directas sobre los extremos, donde no pasa ninguna línea; la del valor mayor va primero. */
    var arriba = y(Math.max(r.meta, r.proyeccion));
    var decimales = Math.max(r.meta, r.proyeccion) < 2e6 ? 2 : 1; /* los mismos en los dos rótulos */
    [["Meta " + millones(r.meta, decimales), r.meta], ["Proyección " + millones(r.proyeccion, decimales), r.proyeccion]]
      .sort(function (p, q) { return q[1] - p[1]; })
      .forEach(function (t, i) {
        svg.appendChild(el("text", { x: x(30), y: arriba - 28 + i * 17, "text-anchor": "end", "class": "rotulo" }, t[0]));
      });
    svg.appendChild(el("text", { x: x(A.corte) + 8, y: y(r.venta) + 18, "class": "rotulo" }, "Real"));

    var guia = el("line", { y1: ar, y2: H - ab, "class": "guia", visibility: "hidden" });
    svg.appendChild(guia);
    var actual = A.corte;
    function ver(d) {
      actual = Math.min(A.diasMes, Math.max(1, d));
      var f = datos[actual - 1], filas = [];
      if (f.real !== undefined) filas.push("Real: " + F.bs(f.real));
      else filas.push("Proyección: " + F.bs(f.proy));
      filas.push("Ritmo de la meta: " + F.bs(f.ritmo));
      guia.setAttribute("x1", x(actual)); guia.setAttribute("x2", x(actual));
      guia.setAttribute("visibility", "visible");
      var caja2 = svg.getBoundingClientRect();
      A.info.mostrar(caja2.left + x(actual), caja2.top + y(f.real !== undefined ? f.real : f.proy), actual + " de " + F.mes(A.mes), filas);
    }
    function apuntar(e) {
      var px = e.clientX - svg.getBoundingClientRect().left;
      ver(Math.round((px - iz) / (W - iz - de) * (A.diasMes - 1)) + 1);
    }
    function quitar() { guia.setAttribute("visibility", "hidden"); A.info.ocultar(); }
    svg.addEventListener("pointermove", apuntar);
    svg.addEventListener("pointerdown", apuntar);
    svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") quitar(); });
    svg.addEventListener("blur", quitar);
    svg.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      ver(actual + (e.key === "ArrowLeft" ? -1 : 1));
    });
    caja.appendChild(svg);

    var cuerpo = $("tabla-linea");
    cuerpo.textContent = "";
    datos.forEach(function (f) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, String(f.dia)));
      tr.appendChild(el("td", {}, f.real === undefined ? "—" : F.num(f.real)));
      tr.appendChild(el("td", {}, f.proy === undefined ? "—" : F.num(f.proy)));
      tr.appendChild(el("td", {}, F.num(f.ritmo)));
      cuerpo.appendChild(tr);
    });
  }

  function barras() {
    var caja = $("grafico-regiones"), cuerpo = $("tabla-regiones");
    caja.textContent = ""; cuerpo.textContent = "";
    var lista = A.regiones.map(function (n) { var r = A.resumen(n); r.nombre = n; return r; });
    var max = Math.max.apply(null, lista.map(function (r) { return Math.max(r.meta, r.proyeccion); }));
    lista.forEach(function (r) {
      var estado = r.cumplimiento >= 1 ? ["supera", "▲ Supera la meta"] : r.cumplimiento < UMBRAL ? ["atrasada", "▼ Atrasada"] : ["cerca", "● Cerca de la meta"];
      var fila = el("div", { "class": "region" + (region && region !== r.nombre ? " apagada" : "") + (region === r.nombre ? " elegida" : ""), "data-region": r.nombre, "data-venta": r.venta, "data-meta": r.meta });
      var cab = el("div", { "class": "region-cab" });
      cab.appendChild(el("strong", {}, r.nombre));
      cab.appendChild(el("span", { "class": "estado " + estado[0] }, estado[1]));
      cab.appendChild(el("span", { "class": "region-pct" }, F.pct(r.cumplimiento)));
      fila.appendChild(cab);
      var pista = el("div", { "class": "pista", tabindex: "0", role: "img", "data-info": "",
        "aria-label": r.nombre + ": ventas " + F.bs(r.venta) + ", proyección " + F.bs(r.proyeccion) + ", meta " + F.bs(r.meta) });
      pista.appendChild(el("span", { "class": "b-proy", style: "width:" + (r.proyeccion / max * 100) + "%" }));
      pista.appendChild(el("span", { "class": "b-real", style: "width:" + (r.venta / max * 100) + "%" }));
      pista.appendChild(el("span", { "class": "b-meta", style: "left:" + (r.meta / max * 100) + "%" }));
      A.info.enlazar(pista, r.nombre, ["Ventas: " + F.bs(r.venta), "Proyección: " + F.bs(r.proyeccion), "Meta: " + F.bs(r.meta)]);
      fila.appendChild(pista);
      caja.appendChild(fila);
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, r.nombre));
      [r.venta, r.proyeccion, r.meta].forEach(function (n) { tr.appendChild(el("td", {}, F.num(n))); });
      cuerpo.appendChild(tr);
    });
  }

  function atencion(r) {
    var lista = r.vendedores.map(function (v) {
      var proy = v.venta * A.habilesMes / A.habilesCorte;
      return { v: v, cumplimiento: proy / v.meta, brecha: v.meta - proy, porDia: Math.ceil(Math.max(0, v.meta - v.venta) / (A.habilesMes - A.habilesCorte)) };
    }).filter(function (x) { return x.cumplimiento < UMBRAL; });
    var criterios = {
      cumplimiento: function (a, b) { return a.cumplimiento - b.cumplimiento; },
      brecha: function (a, b) { return b.brecha - a.brecha; },
      venta: function (a, b) { return b.v.venta - a.v.venta; },
      nombre: function (a, b) { return a.v.nombre.localeCompare(b.v.nombre, "es"); }
    };
    lista.sort(criterios[orden]);
    $("cuenta-atencion").textContent = lista.length === 1 ? "1 vendedor" : lista.length + " vendedores";
    $("sin-atencion").hidden = lista.length > 0;
    $("tabla-atencion").hidden = lista.length === 0;
    var cuerpo = $("filas-atencion");
    cuerpo.textContent = "";
    lista.forEach(function (x) {
      var tr = el("tr", { "data-id": x.v.id, "data-venta": x.v.venta, "data-meta": x.v.meta, "data-cumplimiento": x.cumplimiento, "data-brecha": x.brecha });
      tr.appendChild(el("th", { scope: "row" }, x.v.nombre));
      [["Región", x.v.region], ["Ventas", F.bs(x.v.venta)], ["Meta", F.bs(x.v.meta)], ["Cierre proyectado", F.pct(x.cumplimiento)], ["Brecha proyectada", F.bs(x.brecha)], ["Necesita por día", F.bs(x.porDia)]]
        .forEach(function (c) { tr.appendChild(el("td", { "data-titulo": c[0] }, c[1])); });
      cuerpo.appendChild(tr);
    });
  }

  function pintar() {
    var r = A.resumen(region);
    A.info.ocultar();
    $("conclusion").textContent = titular(r);
    cifras(r);
    linea(r);
    barras();
    atencion(r);
  }
  $("filtro-region").addEventListener("change", function (e) { region = e.target.value; pintar(); });
  $("orden").addEventListener("change", function (e) { orden = e.target.value; atencion(A.resumen(region)); });
  var ancho = 0;
  window.addEventListener("resize", function () {
    var w = $("grafico-linea").clientWidth;
    if (w !== ancho) { ancho = w; linea(A.resumen(region)); }
  });
  pintar();
  ancho = $("grafico-linea").clientWidth;
})();
