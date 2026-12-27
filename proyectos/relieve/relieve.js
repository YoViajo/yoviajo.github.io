/* Demostración: relieve de ventas. Capturas por defecto; el mapa 3D solo en pantallas grandes con WebGL2. */
(function () {
  "use strict";
  var A = window.Aurora, F = A.fmt, el = A.el, R = A.relieve, H = R.hallazgos;
  var $ = function (id) { return document.getElementById(id); };
  var demo = $("demo");

  /* --- Textos de las escenas, iguales en las capturas y en la versión interactiva --- */
  function parte(x) { return F.num(Math.round(x * 100)) + "\u00a0%"; }
  var ESCENAS = [
    { titulo: "La ciudad completa", texto: F.num(H.comercios) + " comercios compraron " + F.bs(H.venta) + " en doce meses. Cada barra es un comercio y su alto es lo que compró." },
    { titulo: "Pocos clientes concentran las ventas", texto: "El 10\u00a0% que más compra reúne el " + parte(H.parteDecima) + " de las ventas. Perder a uno de ellos pesa más que perder a muchos pequeños." },
    { titulo: "Muchos clientes, pocas compras", texto: "La " + H.zona.id + " tiene el " + parte(H.zona.parteComercios) + " de los comercios, pero solo el " + parte(H.zona.parteVenta) + " de las ventas. Conviene revisar qué se ofrece ahí antes de sumar más clientes." },
    { titulo: "Dónde mirar primero", texto: "Cinco zonas reúnen el " + parte(H.parteCinco) + " de las ventas. Ahí conviene cuidar a los clientes actuales; en el resto, aumentar los pedidos." }
  ];
  ESCENAS.forEach(function (e, i) { document.querySelector('[data-escena-texto="' + (i + 1) + '"]').textContent = e.texto; });

  /* --- Tabla por zona --- */
  H.porZona.forEach(function (z) {
    var tr = el("tr");
    tr.appendChild(el("th", { scope: "row" }, z.id));
    [F.num(z.comercios), F.bs(z.venta), F.pct(z.parteVenta), F.bs(Math.round(z.pedidoPromedio))].forEach(function (t) { tr.appendChild(el("td", {}, t)); });
    $("tabla-zonas").appendChild(tr);
  });

  /* --- Variables --- */
  var RUBROS = [["Tienda de barrio", "#008370"], ["Puesto de mercado", "#d9552f"], ["Restaurante", "#6a4fb0"]];
  var GAMA = ["#7fb3a5", "#569a8a", "#2f8070", "#14655a", "#00463c"];
  var APAGADO = [211, 218, 216];
  var TRAMOS = {
    venta: { limites: [15000, 40000, 75000, 150000], rotulos: ["hasta 15.000", "15.000 a 40.000", "40.000 a 75.000", "75.000 a 150.000", "más de 150.000"], titulo: "Ventas en doce meses (Bs)", valor: function (c) { return c.venta; } },
    antiguedad: { limites: [12, 24, 36, 48], rotulos: ["1 a 12", "13 a 24", "25 a 36", "37 a 48", "49 a 60"], titulo: "Antigüedad (meses)", valor: function (c) { return c.antiguedad; } }
  };
  function promedio(c) { return c.venta / c.pedidos; }
  function pedidosTexto(n) { return F.num(n) + (n === 1 ? " pedido" : " pedidos"); }
  var ALTOS = {
    venta: { valor: function (c) { return c.venta; }, nombre: "ventas de los últimos doce meses", texto: function (c) { return "Ventas: " + F.bs(c.venta); }, fmt: F.bs },
    pedidos: { valor: function (c) { return c.pedidos; }, nombre: "número de pedidos en doce meses", texto: function (c) { return "Pedidos: " + F.num(c.pedidos); }, fmt: pedidosTexto },
    promedio: { valor: promedio, nombre: "pedido promedio", texto: function (c) { return "Pedido promedio: " + F.bs(Math.round(promedio(c))); }, fmt: function (n) { return F.bs(Math.round(n)); } }
  };
  function maximo(f) { return R.comercios.reduce(function (m, c) { return Math.max(m, f(c)); }, 0); }
  Object.keys(ALTOS).forEach(function (k) { ALTOS[k].max = maximo(ALTOS[k].valor); });
  var MAX_PEDIDOS = ALTOS.pedidos.max, ALTURA = 310;
  /* El ancho es el lado de la barra; nunca supera la separación entre vecinas. */
  var LADO_IGUAL = R.ladoMaximo * 0.74, LADO_MINIMO = R.ladoMaximo * 0.3;
  var ANCHOS = {
    igual: function () { return LADO_IGUAL; },
    pedidos: function (c) { return LADO_MINIMO + (R.ladoMaximo - LADO_MINIMO) * c.pedidos / MAX_PEDIDOS; },
    antiguedad: function (c) { return LADO_MINIMO + (R.ladoMaximo - LADO_MINIMO) * c.antiguedad / 60; }
  };

  var porId = {};
  R.comercios.forEach(function (c) { porId[c.id] = c; });
  var zonaPorId = {};
  A.zonas.forEach(function (z) { zonaPorId[z.id] = z; });
  var decima = {};
  H.decima.forEach(function (id) { decima[id] = true; });

  /* --- Estado --- */
  var estado = { alto: "venta", ancho: "igual", color: "rubro", rubro: "", escena: 1, libre: false, elegido: null };
  var instancia = null, camara = null, datosVisibles = R.comercios, dibujos = 0, zonaCursor = null;
  var lienzo = $("lienzo");
  var reducido = window.matchMedia("(prefers-reduced-motion: reduce)");
  var celular = window.matchMedia("(max-width: 759px), (pointer: coarse) and (max-height: 500px)");

  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }); }
  var RUBRO_RGB = {}, GAMA_RGB = GAMA.map(rgb);
  RUBROS.forEach(function (r) { RUBRO_RGB[r[0]] = rgb(r[1]); });
  function colorBase(c) {
    if (estado.color === "rubro") return RUBRO_RGB[c.rubro];
    var t = TRAMOS[estado.color], v = t.valor(c), i = 0;
    while (i < t.limites.length && v > t.limites[i]) i++;
    return GAMA_RGB[i];
  }
  function destacado(c) {
    if (estado.libre) return true;
    if (estado.escena === 2) return !!decima[c.id];
    if (estado.escena === 3) return c.zona === H.zona.id;
    if (estado.escena === 4) return H.cinco.indexOf(c.zona) >= 0;
    return true;
  }
  function color(c) {
    if (c.id === estado.elegido) return [12, 20, 18];
    return destacado(c) ? colorBase(c) : APAGADO;
  }
  function zonasResaltadas() {
    if (estado.libre) return [];
    if (estado.escena === 3) return [H.zona.id];
    if (estado.escena === 4) return H.cinco;
    return [];
  }

  /* --- Geometría --- */
  function hexagono(z, radio, altura) {
    var puntos = [];
    for (var i = 0; i <= 6; i++) {
      var a = Math.PI / 180 * (60 * i + 90);
      puntos.push([z.cx + radio * Math.cos(a), z.cy + radio * Math.sin(a), altura]);
    }
    return puntos;
  }
  function cuadrado(c) {
    var m = ANCHOS[estado.ancho](c) / 2;
    return [[c.x - m, c.y - m, 1], [c.x + m, c.y - m, 1], [c.x + m, c.y + m, 1], [c.x - m, c.y + m, 1]];
  }
  function alto(c) { return ALTURA * ALTOS[estado.alto].valor(c) / ALTOS[estado.alto].max; }

  /* --- Cámara --- */
  function vertical() { return lienzo.clientWidth < lienzo.clientHeight; }
  /* Acercamiento con el que una caja de w por d (suelo) y h (alto) entra en el lienzo. */
  function encaje(w, d, h, giro, incl) {
    var g = Math.abs(giro) * Math.PI / 180, i = incl * Math.PI / 180;
    var ancho = w * Math.abs(Math.cos(g)) + d * Math.abs(Math.sin(g));
    var fondo = w * Math.abs(Math.sin(g)) + d * Math.abs(Math.cos(g));
    var altoVisto = fondo * Math.sin(i) + h * Math.cos(i);
    return Math.log2(Math.min(lienzo.clientWidth / ancho, lienzo.clientHeight / altoVisto));
  }
  function vistaDeEscena(n) {
    var v = vertical();
    if (n === 3) {
      var z = zonaPorId[H.zona.id];
      return { target: [z.cx, z.cy + (v ? 0 : 8), 25], rotationOrbit: -12, rotationX: 64, zoom: encaje(v ? 230 : 330, v ? 250 : 330, 80, 12, 64) };
    }
    if (n === 4 && v) {
      /* En vertical se encuadran solo las cinco zonas, sin girar, para que cada nombre quede en su hexágono.
         Arriba se reservan unos 70 px para la leyenda. */
      var xs = H.cinco.map(function (id) { return zonaPorId[id].cx; }), ys = H.cinco.map(function (id) { return zonaPorId[id].cy; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var incl4 = 58, sen = Math.sin(incl4 * Math.PI / 180);
      var z4 = Math.log2(Math.min((lienzo.clientWidth - 16) / (x1 - x0 + 185), (lienzo.clientHeight - 90) / ((y1 - y0 + 200) * sen + 90)));
      return { target: [(x0 + x1) / 2, (y0 + y1) / 2 + 18 / Math.pow(2, z4) / sen, 20], rotationOrbit: 0, rotationX: incl4, zoom: z4 - 0.1 };
    }
    /* En un lienzo vertical la ciudad se gira para que su lado largo quede de arriba abajo. */
    var vistas = v ? { 1: [-78, 56], 2: [-102, 48] } : { 1: [-14, 44], 2: [16, 36], 4: [0, 54] };
    var giro = vistas[n][0], incl = vistas[n][1];
    return { target: [0, 0, v ? 190 : 45], rotationOrbit: giro, rotationX: incl, zoom: encaje(1090, 930, 190, giro, incl) - (v ? 0 : n === 4 ? 0.12 : 0.02) };
  }
  function mover(cambios, volar) {
    camara = Object.assign({ minRotationX: 15, maxRotationX: 88, minZoom: -3, maxZoom: 3.5 }, camara, cambios);
    delete camara.transitionDuration; delete camara.transitionInterpolator;
    var vista = camara;
    if (volar && !reducido.matches) {
      vista = Object.assign({}, camara, { transitionDuration: 900, transitionInterpolator: new window.deck.LinearInterpolator(["target", "zoom", "rotationOrbit", "rotationX"]) });
    }
    instancia.setProps({ viewState: vista });
  }

  /* --- Dibujo --- */
  function capas() {
    var D = window.deck, plano = D.COORDINATE_SYSTEM.CARTESIAN;
    var resaltadas = zonasResaltadas();
    var elegido = estado.elegido && porId[estado.elegido];
    /* Los 32 nombres a la vez se cruzan con las barras: se rotulan las zonas de las que habla la escena o,
       si la escena no señala ninguna, la que está bajo el cursor y la del comercio elegido. */
    var rotuladas = A.zonas.filter(function (z) {
      if (resaltadas.length) return resaltadas.indexOf(z.id) >= 0;
      return z.id === zonaCursor || (!!elegido && z.id === elegido.zona);
    });
    var lista = [
      new D.SolidPolygonLayer({ id: "suelo", coordinateSystem: plano, data: A.zonas, pickable: true, getPolygon: function (z) { return hexagono(z, 98, 0); }, getFillColor: [255, 255, 255], material: false }),
      new D.PathLayer({ id: "bordes", coordinateSystem: plano, data: A.zonas, getPath: function (z) { return hexagono(z, 98, 0.6); }, getColor: [163, 177, 173], widthUnits: "pixels", getWidth: 1 }),
      new D.PathLayer({ id: "resalte", coordinateSystem: plano, data: A.zonas.filter(function (z) { return resaltadas.indexOf(z.id) >= 0; }),
        getPath: function (z) { return hexagono(z, 96, 1); }, getColor: [12, 20, 18], widthUnits: "pixels", getWidth: 3 }),
      new D.SolidPolygonLayer({ id: "barras", coordinateSystem: plano, data: datosVisibles, extruded: true, pickable: true,
        getPolygon: cuadrado, getElevation: alto, getFillColor: color,
        material: { ambient: 0.72, diffuse: 0.42, shininess: 1, specularColor: [0, 0, 0] },
        updateTriggers: { getPolygon: [estado.ancho], getElevation: [estado.alto], getFillColor: [estado.color, estado.escena, estado.libre, estado.elegido] } }),
      new D.TextLayer({ id: "rotulos", coordinateSystem: plano, data: rotuladas, getPosition: function (z) { return [z.cx, z.cy - 74, 2]; },
        getText: function (z) { return z.id; }, getSize: 16, sizeUnits: "pixels", getColor: [22, 32, 30],
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", fontWeight: 600, characterSet: "Zona 0123456789",
        fontSettings: { sdf: true }, outlineWidth: 4, outlineColor: [255, 255, 255, 255], parameters: { depthCompare: "always" } })
    ];
    if (elegido) {
      var m = R.ladoMaximo;
      lista.push(new D.PathLayer({ id: "marca", coordinateSystem: plano, data: [elegido], widthUnits: "pixels", getWidth: 3, getColor: [12, 20, 18],
        getPath: function (c) { var p = []; for (var i = 0; i <= 24; i++) p.push([c.x + m * 1.3 * Math.cos(i * Math.PI / 12), c.y + m * 1.3 * Math.sin(i * Math.PI / 12), 2]); return p; },
        parameters: { depthCompare: "always" } }));
      lista.push(new D.TextLayer({ id: "marca-rotulo", coordinateSystem: plano, data: [elegido], getPosition: function (c) { return [c.x, c.y, alto(c) + 8]; },
        getText: function (c) { return c.id.replace("c", "C-"); }, getSize: 17, getPixelOffset: [0, -12], getColor: [12, 20, 18], fontWeight: 700,
        fontFamily: "system-ui, sans-serif", characterSet: "C-0123456789",
        /* Halo blanco en lugar de fondo: en esta vista el fondo de TextLayer se dibuja desmedido. */
        fontSettings: { sdf: true }, outlineWidth: 5, outlineColor: [255, 255, 255, 255],
        parameters: { depthCompare: "always" }, updateTriggers: { getPosition: [estado.alto] } }));
    }
    return lista;
  }
  function redibujar() { if (instancia) instancia.setProps({ layers: capas() }); }
  function apuntarZona(id) {
    if (id === zonaCursor) return;
    zonaCursor = id;
    redibujar();
  }

  function leyenda() {
    var caja = $("leyenda");
    caja.textContent = "";
    var lista = estado.color === "rubro" ? RUBROS.filter(function (r) { return !estado.rubro || r[0] === estado.rubro; })
      : TRAMOS[estado.color].rotulos.map(function (t, i) { return [t, GAMA[i]]; });
    caja.appendChild(el("span", { "class": "leyenda-titulo" }, estado.color === "rubro" ? "Rubro" : TRAMOS[estado.color].titulo));
    lista.forEach(function (x) {
      var s = el("span");
      s.appendChild(el("i", { "class": "caja", style: "background:" + x[1] }));
      s.appendChild(document.createTextNode(x[0]));
      caja.appendChild(s);
    });
    if (!estado.libre && estado.escena > 1) {
      var g = el("span");
      g.appendChild(el("i", { "class": "caja", style: "background:rgb(" + APAGADO.join(",") + ")" }));
      g.appendChild(document.createTextNode("Resto"));
      caja.appendChild(g);
    }
    var a = ALTOS[estado.alto];
    var ancho = estado.ancho === "igual" ? "igual para todos" : estado.ancho === "pedidos"
      ? "número de pedidos (hasta " + F.num(MAX_PEDIDOS) + ")" : "antigüedad como cliente (hasta 60 meses)";
    $("nota-variables").textContent = "Alto: " + a.nombre + ", desde cero; la barra más alta vale " + a.fmt(a.max) + ". Ancho: " + ancho + ". Color: " +
      (estado.color === "rubro" ? "rubro del comercio." : TRAMOS[estado.color].titulo.toLowerCase().replace("(bs)", "(Bs)") + ", en cinco tramos.");
  }

  function tarjeta() {
    $("visita-numero").textContent = estado.libre ? "Exploración libre" : "Visita guiada · " + estado.escena + " de " + ESCENAS.length;
    $("visita-titulo").textContent = estado.libre ? "Explora por tu cuenta" : ESCENAS[estado.escena - 1].titulo;
    $("visita-texto").textContent = estado.libre ? "Arrastra para girar, elige las variables y haz clic en una barra para ver el comercio." : ESCENAS[estado.escena - 1].texto;
    $("visita-pasos").hidden = estado.libre;
    $("visita-volver").hidden = !estado.libre;
    $("anterior").disabled = estado.escena === 1;
    $("siguiente-escena").disabled = estado.escena === ESCENAS.length;
  }

  function ficha() {
    var c = estado.elegido && porId[estado.elegido];
    $("ficha-vacia").hidden = !!c;
    $("ficha-llena").hidden = !c;
    Array.prototype.forEach.call(document.querySelectorAll("[data-comercio]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-comercio") === estado.elegido));
    });
    if (!c) return;
    $("ficha-titulo").textContent = c.nombre;
    var dl = $("ficha-datos");
    dl.textContent = "";
    [["rubro", "Rubro", c.rubro], ["zona", "Zona", c.zona], ["venta", "Ventas", F.bs(c.venta)], ["pedidos", "Pedidos", F.num(c.pedidos)],
      ["promedio", "Pedido promedio", F.bs(Math.round(promedio(c)))], ["antiguedad", "Antigüedad", F.num(c.antiguedad) + (c.antiguedad === 1 ? " mes" : " meses")]]
      .forEach(function (d) {
        var fila = el("div");
        fila.appendChild(el("dt", {}, d[1]));
        fila.appendChild(el("dd", { "data-dato": d[0] }, d[2]));
        dl.appendChild(fila);
      });
  }

  function actualizar() {
    ["alto", "ancho", "color", "rubro"].forEach(function (k) { $("v-" + k).value = estado[k]; });
    tarjeta(); leyenda(); ficha(); redibujar();
  }

  function filtrar() {
    datosVisibles = estado.rubro ? R.comercios.filter(function (c) { return c.rubro === estado.rubro; }) : R.comercios;
    if (estado.elegido && estado.rubro && porId[estado.elegido].rubro !== estado.rubro) estado.elegido = null;
  }

  /* Cada escena repone los controles, el filtro y la selección. */
  function escena(n, volar) {
    Object.assign(estado, { alto: "venta", ancho: "igual", color: "rubro", rubro: "", escena: n, libre: false, elegido: null });
    filtrar();
    A.info.ocultar();
    mover(vistaDeEscena(n), volar);
    actualizar();
  }
  /* Quien toca un control deja la visita: se quitan los resaltes y la cámara queda donde está. */
  function liberar() { estado.libre = true; }

  function seleccionar(id, centrar) {
    liberar();
    var c = porId[id];
    if (c && estado.rubro && c.rubro !== estado.rubro) { estado.rubro = ""; filtrar(); }
    estado.elegido = id;
    A.info.ocultar();
    if (c && centrar) mover({ target: [c.x, c.y, alto(c) / 2], zoom: Math.max(camara.zoom, encaje(380, 330, 200, camara.rotationOrbit % 90, camara.rotationX)) }, true);
    actualizar();
  }

  function zoom(paso) { mover({ zoom: Math.min(3.5, Math.max(-3, camara.zoom + paso)) }, false); redibujar(); }
  function girar(paso) { mover({ rotationOrbit: camara.rotationOrbit + paso }, false); }

  function construir() {
    var D = window.deck;
    var conFoco = false, sobreBarra = false;
    var controlador = function () { return { scrollZoom: conFoco ? { speed: 0.01, smooth: false } : false, keyboard: false, doubleClickZoom: false, inertia: false }; };
    camara = null;
    var luz = new D.LightingEffect({
      /* Ambiente más sol suman 1 en la cara superior: ahí el color es el de la leyenda. */
      ambiente: new D.AmbientLight({ color: [255, 255, 255], intensity: 1.0 }),
      sol: new D.DirectionalLight({ color: [255, 255, 255], intensity: 0.9, direction: [-1, 2, -2.5] })
    });
    instancia = new D.Deck({
      parent: lienzo,
      views: new D.OrbitView({ orbitAxis: "Z", fovy: 30, near: 0.01, far: 100 }),
      controller: controlador(),
      effects: [luz],
      layers: [],
      /* En pantallas táctiles el dedo en vertical sigue desplazando la página. */
      touchAction: "pan-y",
      viewState: { target: [0, 0, 0], zoom: 0, rotationX: 45, rotationOrbit: 0 },
      getCursor: function (s) { return s.isDragging ? "grabbing" : sobreBarra ? "pointer" : "grab"; },
      onViewStateChange: function (e) {
        camara = e.viewState;
        instancia.setProps({ viewState: camara });
      },
      onInteractionStateChange: function (s) { if (!s.isDragging && !s.inTransition && !s.isZooming) redibujar(); },
      onAfterRender: function () { dibujos++; if (demo.dataset.listo !== "interactiva") demo.dataset.listo = "interactiva"; },
      onHover: function (p) {
        var o = p.object;
        sobreBarra = !!(o && o.venta);
        apuntarZona(o ? (sobreBarra ? o.zona : o.id) : null);
        if (!sobreBarra) { A.info.ocultar(); return; }
        var r = lienzo.getBoundingClientRect(), c = p.object;
        var filas = [c.rubro, c.zona, ALTOS[estado.alto].texto(c)];
        if (estado.ancho === "pedidos" && estado.alto !== "pedidos") filas.push(ALTOS.pedidos.texto(c));
        if (estado.ancho === "antiguedad" || estado.color === "antiguedad") filas.push("Antigüedad: " + F.num(c.antiguedad) + " meses");
        if (estado.color === "venta" && estado.alto !== "venta") filas.push(ALTOS.venta.texto(c));
        A.info.mostrar(r.left + p.x, r.top + p.y, c.nombre, filas);
      },
      onClick: function (p) { if (p.object && p.object.venta) seleccionar(p.object.id, false); },
      onError: function () { respaldo(); }
    });
    lienzo.addEventListener("focus", function () { conFoco = true; instancia.setProps({ controller: controlador() }); });
    lienzo.addEventListener("blur", function () { conFoco = false; instancia.setProps({ controller: controlador() }); });
    lienzo.addEventListener("pointerdown", function () { lienzo.focus({ preventScroll: true }); });
    lienzo.addEventListener("pointerleave", function () { A.info.ocultar(); apuntarZona(null); });
    lienzo.addEventListener("webglcontextlost", respaldo, true);
    lienzo.addEventListener("keydown", function (e) {
      var acciones = {
        ArrowLeft: function () { girar(-10); }, ArrowRight: function () { girar(10); },
        ArrowUp: function () { mover({ rotationX: Math.min(88, camara.rotationX + 6) }, false); },
        ArrowDown: function () { mover({ rotationX: Math.max(15, camara.rotationX - 6) }, false); },
        "+": function () { zoom(0.3); }, "=": function () { zoom(0.3); }, "-": function () { zoom(-0.3); }, "−": function () { zoom(-0.3); }
      };
      if (acciones[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); A.info.ocultar(); acciones[e.key](); }
    });

    ["alto", "ancho", "color", "rubro"].forEach(function (k) {
      $("v-" + k).addEventListener("change", function () {
        liberar(); estado[k] = this.value;
        filtrar(); A.info.ocultar(); actualizar();
      });
    });
    $("girar-izquierda").addEventListener("click", function () { girar(-20); });
    $("girar-derecha").addEventListener("click", function () { girar(20); });
    $("acercar").addEventListener("click", function () { zoom(0.35); });
    $("alejar").addEventListener("click", function () { zoom(-0.35); });
    $("vista-inicial").addEventListener("click", function () { mover(vistaDeEscena(estado.libre ? 1 : estado.escena), true); redibujar(); });
    $("anterior").addEventListener("click", function () { escena(estado.escena - 1, true); });
    $("siguiente-escena").addEventListener("click", function () { escena(estado.escena + 1, true); });
    $("explorar").addEventListener("click", function () { liberar(); actualizar(); lienzo.focus({ preventScroll: true }); });
    $("visita-volver").addEventListener("click", function () { escena(estado.escena, true); });
    $("quitar").addEventListener("click", function () { estado.elegido = null; actualizar(); });

    H.diezMayores.forEach(function (id) {
      var c = porId[id], li = el("li");
      var b = el("button", { type: "button", "data-comercio": id, "aria-pressed": "false" });
      b.appendChild(el("strong", {}, c.nombre));
      b.appendChild(el("span", {}, F.bs(c.venta) + " · " + c.zona));
      b.addEventListener("click", function () { seleccionar(id, true); });
      li.appendChild(b);
      $("mayores").appendChild(li);
    });

    var medida = lienzo.clientWidth + "x" + lienzo.clientHeight;
    new ResizeObserver(function () {
      var m = lienzo.clientWidth + "x" + lienzo.clientHeight;
      if (m === medida || !lienzo.clientWidth) return;
      medida = m;
      if (!estado.libre && !estado.elegido) { mover(vistaDeEscena(estado.escena), false); redibujar(); }
    }).observe(lienzo);
  }

  /* --- Capturas o versión interactiva --- */
  var pedida = false, fallida = false;
  function mostrar(interactiva) {
    $("interactivo").hidden = !interactiva;
    $("capturas").hidden = interactiva;
  }
  function respaldo() {
    fallida = true;
    A.info.ocultar();
    mostrar(false);
    demo.dataset.listo = "capturas";
  }
  function hayWebGL2() {
    try { return !!document.createElement("canvas").getContext("webgl2"); } catch (e) { return false; }
  }
  function decidir() {
    if (celular.matches || fallida) { mostrar(false); demo.dataset.listo = "capturas"; return; }
    if (instancia) { mostrar(true); demo.dataset.listo = "interactiva"; return; }
    if (!hayWebGL2()) { respaldo(); return; }
    if (pedida) return;
    pedida = true;
    var s = document.createElement("script");
    s.src = "lib/deck-relieve.min.js";
    s.onerror = respaldo;
    s.onload = function () {
      try {
        if (celular.matches) { pedida = false; return; }
        mostrar(true);
        construir();
        escena(1, false);
      } catch (e) { respaldo(); }
    };
    document.head.appendChild(s);
  }
  if (celular.addEventListener) celular.addEventListener("change", decidir);

  R.vista = {
    estado: estado,
    camara: function () { return camara; },
    dibujos: function () { return dibujos; },
    barras: function () { return datosVisibles.map(function (c) { return { id: c.id, x: c.x, y: c.y, lado: ANCHOS[estado.ancho](c), alto: alto(c), color: color(c) }; }); },
    pantalla: function (id) {
      var c = porId[id];
      return R.vista.proyectar(c.x, c.y, alto(c) + 1);
    },
    proyectar: function (x, y, z) {
      var p = instancia.getViewports()[0].project([x, y, z]);
      return [p[0], p[1]];
    },
    rotulos: function () {
      return instancia.props.layers.filter(function (c) { return c.id === "rotulos"; })[0].props.data.map(function (z) { return z.id; });
    }
  };
  decidir();
})();
