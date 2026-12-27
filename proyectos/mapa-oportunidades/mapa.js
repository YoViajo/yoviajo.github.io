/* Demostración: mapa de oportunidades. */
(function () {
  "use strict";
  var A = window.Aurora, F = A.fmt, el = A.el;
  var $ = function (id) { return document.getElementById(id); };
  var TONOS = ["#8fbaae", "#649d90", "#3f7d71", "#1f6357", "#00463c"];
  var CAPAS = {
    potencial: { nombre: "Potencial (comercios)", valor: function (z) { return z.potencial; }, texto: function (n) { return F.num(n); } },
    cobertura: { nombre: "Cobertura actual", valor: function (z) { return z.clientes / z.potencial; }, texto: function (n) { return F.pct(n, 0); } },
    oportunidad: { nombre: "Oportunidad (comercios sin atender)", valor: function (z) { return z.potencial - z.clientes; }, texto: function (n) { return F.num(n); } }
  };
  var capa = "oportunidad";
  var prioridad = A.zonas.slice().sort(function (a, b) { return (b.potencial - b.clientes) - (a.potencial - a.clientes) || b.potencial - a.potencial; }).slice(0, 5);
  var elegida = prioridad[0];
  var objetivo = function () { return +$("objetivo").value / 100; };
  /* Se calcula en centésimas enteras para evitar errores de coma flotante. */
  function porGanar(z) { return Math.max(0, Math.ceil(z.potencial * +$("objetivo").value / 100) - z.clientes); }

  function mapa() {
    var caja = $("mapa");
    var activo = document.activeElement && document.activeElement.getAttribute("data-zona");
    caja.textContent = "";
    var W = Math.min(520, Math.max(300, caja.clientWidth));
    var ancho = W / 6.5, lado = ancho / Math.sqrt(3), H = lado * (1.5 * 5 + 2);
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "group", "aria-label": "Mapa esquemático de zonas" });
    var def = CAPAS[capa];
    var valores = A.zonas.map(def.valor), min = Math.min.apply(null, valores), max = Math.max.apply(null, valores);
    var tramo = (max - min) / TONOS.length;
    var elegidaG;
    A.zonas.forEach(function (z) {
      var cx = ancho * (z.col + 0.5 + (z.fila % 2) * 0.5), cy = lado * (1 + 1.5 * z.fila);
      var v = def.valor(z), paso = Math.min(TONOS.length - 1, Math.floor((v - min) / tramo));
      var puntos = [];
      for (var i = 0; i < 6; i++) {
        var ang = Math.PI / 180 * (60 * i - 90);
        puntos.push((cx + (lado - 1.5) * Math.cos(ang)).toFixed(1) + "," + (cy + (lado - 1.5) * Math.sin(ang)).toFixed(1));
      }
      var puesto = prioridad.indexOf(z) + 1;
      var g = el("g", { "class": "zona" + (z === elegida ? " elegida" : "") + (puesto ? " prioritaria" : ""), tabindex: "0", role: "button", "data-zona": z.id, "data-info": "", "data-paso": paso,
        "aria-pressed": String(z === elegida), "aria-label": z.id + ", " + def.nombre + ": " + def.texto(v) + (puesto ? " n.º " + puesto + " en prioridad" : "") });
      g.appendChild(el("polygon", { points: puntos.join(" "), fill: TONOS[paso] }));
      var clase = paso < 2 ? "h-oscuro" : "h-claro";
      g.appendChild(el("text", { x: cx, y: cy + (puesto ? -2 : 5), "text-anchor": "middle", "class": clase }, def.texto(v).replace("\u00a0", "")));
      if (puesto) g.append(" ", el("text", { x: cx, y: cy + 15, "text-anchor": "middle", "class": clase + " h-puesto" }, "n.º " + puesto));
      g.addEventListener("click", function () { elegir(z); });
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(z); }
      });
      A.info.enlazar(g, z.id, [def.nombre + ": " + def.texto(v)]);
      if (z === elegida) elegidaG = g; else svg.appendChild(g);
    });
    svg.appendChild(elegidaG); /* al frente para que su borde se vea completo */
    caja.appendChild(svg);
    if (activo) {
      var n = svg.querySelector('[data-zona="' + activo + '"]');
      if (n) n.focus({ preventScroll: true });
    }
    var leyenda = $("leyenda");
    leyenda.textContent = "";
    leyenda.appendChild(el("span", { "class": "leyenda-titulo" }, def.nombre));
    var escala = el("span", { "class": "escala" });
    escala.appendChild(el("span", {}, def.texto(min)));
    TONOS.forEach(function (t) { escala.appendChild(el("span", { "class": "muestra", style: "background:" + t })); });
    escala.appendChild(el("span", {}, def.texto(max)));
    leyenda.appendChild(escala);
  }

  function ficha() {
    var z = elegida, datos = [
      ["potencial", "Comercios potenciales", F.num(z.potencial)],
      ["clientes", "Clientes actuales", F.num(z.clientes)],
      ["cobertura", "Cobertura", F.pct(z.clientes / z.potencial)],
      ["oportunidad", "Sin atender", F.num(z.potencial - z.clientes)],
      ["ganar", "Por ganar para llegar al " + F.pct(objetivo(), 0), F.num(porGanar(z))]
    ];
    $("ficha-titulo").textContent = z.id;
    var dl = $("ficha-datos");
    dl.textContent = "";
    datos.forEach(function (d) {
      var fila = el("div");
      fila.appendChild(el("dt", {}, d[1]));
      fila.appendChild(el("dd", { "data-dato": d[0] }, d[2]));
      dl.appendChild(fila);
    });
  }

  function listas() {
    var ol = $("prioridad");
    ol.textContent = "";
    prioridad.forEach(function (z) {
      var li = el("li");
      var b = el("button", { type: "button", "data-prioridad": z.id, "aria-pressed": String(z === elegida) });
      b.appendChild(el("strong", {}, (prioridad.indexOf(z) + 1) + ". " + z.id));
      b.appendChild(el("span", {}, F.num(z.potencial - z.clientes) + " sin atender · " + F.num(porGanar(z)) + " por ganar"));
      b.addEventListener("click", function () { elegir(z); });
      li.appendChild(b);
      ol.appendChild(li);
    });
    var total = A.zonas.reduce(function (s, z) { return s + porGanar(z); }, 0);
    $("total-ganar").textContent = F.num(total);
    $("objetivo-valor").textContent = F.pct(objetivo(), 0);
    $("objetivo-resultado").textContent = F.pct(objetivo(), 0);
    var pot = A.zonas.reduce(function (s, z) { return s + z.potencial; }, 0);
    var cli = A.zonas.reduce(function (s, z) { return s + z.clientes; }, 0);
    $("cobertura-total").textContent = "Cobertura actual de la ciudad: " + F.pct(cli / pot, 0) + " (" + F.num(cli) + " clientes de " + F.num(pot) + " comercios).";
    var cuerpo = $("tabla-zonas");
    cuerpo.textContent = "";
    A.zonas.forEach(function (z) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, z.id));
      [F.num(z.potencial), F.num(z.clientes), F.pct(z.clientes / z.potencial), F.num(z.potencial - z.clientes), F.num(porGanar(z))]
        .forEach(function (t) { tr.appendChild(el("td", {}, t)); });
      cuerpo.appendChild(tr);
    });
  }

  function elegir(z) {
    var foco = document.activeElement && document.activeElement.getAttribute("data-prioridad");
    elegida = z;
    A.info.ocultar();
    mapa(); ficha(); listas();
    if (foco) document.querySelector('[data-prioridad="' + foco + '"]').focus({ preventScroll: true });
  }

  Array.prototype.forEach.call(document.querySelectorAll('input[name="capa"]'), function (r) {
    r.addEventListener("change", function () { capa = r.value; A.info.ocultar(); mapa(); });
  });
  $("objetivo").addEventListener("input", function () { ficha(); listas(); });
  var anterior = 0;
  window.addEventListener("resize", function () {
    var w = $("mapa").clientWidth;
    if (w !== anterior) { anterior = w; mapa(); }
  });
  mapa(); ficha(); listas();
  anterior = $("mapa").clientWidth;
})();
