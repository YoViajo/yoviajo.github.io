/* Demostración: portal del vendedor. */
(function () {
  "use strict";
  var A = window.Aurora, F = A.fmt, el = A.el;
  var $ = function (id) { return document.getElementById(id); };
  var visitados = {};
  var selector = $("vendedor");

  A.regiones.forEach(function (r) {
    var grupo = el("optgroup", { label: "Región " + r });
    A.vendedores.filter(function (v) { return v.region === r; }).forEach(function (v) {
      grupo.appendChild(el("option", { value: v.id }, v.nombre));
    });
    selector.appendChild(grupo);
  });
  /* Arranca con un vendedor que también figura en la lista de atención del tablero gerencial. */
  var inicial = A.vendedores.filter(function (v) { return v.region === "Sur"; })[0];
  selector.value = inicial.id;

  function semanas(v) {
    var lista = [];
    A.calendario.forEach(function (fecha, i) {
      var lunes = new Date(fecha.getTime() - ((fecha.getUTCDay() + 6) % 7) * 86400000);
      var clave = lunes.getTime();
      if (!lista.length || lista[lista.length - 1].clave !== clave) lista.push({ clave: clave, lunes: lunes, total: 0 });
      lista[lista.length - 1].total += v.diario[i];
    });
    return lista.slice(-6);
  }

  function pintar() {
    var v = A.vendedores.filter(function (x) { return x.id === selector.value; })[0];
    var avance = v.venta / v.meta;
    var esperado = A.habilesCorte / A.habilesMes;
    var falta = Math.max(0, v.meta - v.venta);
    var restantes = A.habilesMes - A.habilesCorte;
    A.info.ocultar();

    $("p-region").textContent = "Región " + v.region;
    $("p-avance").textContent = F.pct(avance);
    $("p-venta").textContent = F.bs(v.venta) + " de " + F.bs(v.meta);
    $("p-venta").setAttribute("data-venta", v.venta);
    $("p-venta").setAttribute("data-meta", v.meta);
    $("p-barra").style.width = Math.min(100, avance * 100) + "%";
    $("p-marca").style.left = (esperado * 100) + "%";
    var estado = $("p-estado");
    var atrasado = avance < esperado * 0.9;
    estado.className = "estado " + (avance >= esperado ? "supera" : atrasado ? "atrasada" : "cerca");
    estado.textContent = avance >= esperado ? "▲ Vas por delante" : atrasado ? "▼ Vas con atraso" : "● Vas algo por debajo";
    $("p-ritmo").textContent = "A esta fecha deberías llevar el " + F.pct(esperado, 0) + ".";
    $("p-dia").textContent = falta ? F.bs(Math.ceil(falta / restantes)) : "Meta alcanzada";
    $("p-dia-nota").textContent = falta ? "Durante los " + restantes + " días hábiles que quedan. Faltan " + F.bs(falta) + "." : "";

    var pares = A.vendedores.filter(function (x) { return x.region === v.region; })
      .sort(function (a, b) { return b.venta / b.meta - a.venta / a.meta; });
    $("p-puesto").textContent = (pares.indexOf(v) + 1) + ".º de " + pares.length;

    var lista = semanas(v), max = Math.max.apply(null, lista.map(function (s) { return s.total; }));
    var caja = $("p-semanas"), tabla = $("p-tabla-semanas");
    caja.textContent = ""; tabla.textContent = "";
    lista.forEach(function (s, i) {
      var enCurso = i === lista.length - 1;
      var rotulo = s.lunes.getUTCDate() + "/" + (s.lunes.getUTCMonth() + 1);
      var titulo = "Semana del " + s.lunes.getUTCDate() + " de " + F.mes(s.lunes.getUTCMonth()) + (enCurso ? " (en curso)" : "");
      var col = el("div", { "class": "semana" + (enCurso ? " en-curso" : ""), tabindex: "0", role: "img", "data-info": "", "aria-label": titulo + ": " + F.bs(s.total) });
      col.appendChild(el("span", { "class": "s-valor" }, F.num(s.total / 1000)));
      var hueco = el("span", { "class": "s-hueco" });
      hueco.appendChild(el("span", { "class": "s-barra", style: "height:" + (s.total / max * 100) + "%" }));
      col.appendChild(hueco);
      col.appendChild(el("span", { "class": "s-rotulo" }, rotulo));
      A.info.enlazar(col, titulo, [F.bs(s.total)]);
      caja.appendChild(col);
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, titulo));
      tr.appendChild(el("td", {}, F.num(s.total)));
      tabla.appendChild(tr);
    });

    var visitas = $("p-visitas");
    visitas.textContent = "";
    v.visitas.forEach(function (x) {
      var li = el("li");
      li.appendChild(el("strong", {}, x.comercio));
      li.appendChild(el("span", {}, x.dia + " de " + F.mes(A.mes) + " · " + (x.pedido ? "con pedido" : "sin pedido")));
      visitas.appendChild(li);
    });

    var marcas = visitados[v.id] = visitados[v.id] || {};
    var proximos = $("p-proximos");
    proximos.textContent = "";
    function contar() {
      var n = Object.keys(marcas).filter(function (k) { return marcas[k]; }).length;
      $("p-contador").textContent = n + " de " + v.proximos.length + " visitas hechas";
    }
    v.proximos.forEach(function (x, i) {
      var li = el("li");
      var etiqueta = el("label", { "class": "marcar" });
      var casilla = el("input", { type: "checkbox" });
      casilla.checked = !!marcas[i];
      casilla.addEventListener("change", function () { marcas[i] = casilla.checked; contar(); });
      var texto = el("span");
      texto.appendChild(el("strong", {}, x.comercio));
      texto.appendChild(el("span", {}, "Programada: " + x.dia + " de " + F.mes(A.mes)));
      etiqueta.appendChild(casilla);
      etiqueta.appendChild(texto);
      li.appendChild(etiqueta);
      proximos.appendChild(li);
    });
    contar();
  }
  selector.addEventListener("change", pintar);
  pintar();
})();
