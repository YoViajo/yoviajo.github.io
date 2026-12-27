/* Datos ficticios de Distribuidora Aurora. Generador único: los datos son siempre los mismos.
   Las tres demostraciones leen de aquí; no se usa la fecha del sistema. */
(function () {
  "use strict";
  var SEMILLA = 20261118;
  function crearAzar(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var azar = crearAzar(SEMILLA);
  function entre(a, b) { return a + (b - a) * azar(); }
  function entero(a, b) { return Math.floor(entre(a, b + 1)); }

  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
    "septiembre", "octubre", "noviembre", "diciembre"];
  var ANIO = 2026, MES = 10, CORTE = 18, DIAS_MES = 30;

  function habil(fecha) { return fecha.getUTCDay() !== 0; } /* lunes a sábado */
  function habilesHasta(dia) {
    var n = 0;
    for (var d = 1; d <= dia; d++) if (habil(new Date(Date.UTC(ANIO, MES, d)))) n++;
    return n;
  }
  var HABILES_CORTE = habilesHasta(CORTE), HABILES_MES = habilesHasta(DIAS_MES);

  /* Reparte un total entero entre varios días con pesos al azar; la suma es exacta. */
  function repartir(total, n) {
    var pesos = [], suma = 0, i;
    for (i = 0; i < n; i++) { pesos.push(entre(0.7, 1.3)); suma += pesos[i]; }
    var partes = [], usado = 0;
    for (i = 0; i < n - 1; i++) { partes.push(Math.floor(total * pesos[i] / suma)); usado += partes[i]; }
    partes.push(total - usado);
    return partes;
  }

  /* Historia intencional: ritmo proyectado de cada región respecto de su meta. */
  var REGIONES = [
    { nombre: "Norte", ritmo: 0.975 }, { nombre: "Sur", ritmo: 0.79 },
    { nombre: "Este", ritmo: 1.08 }, { nombre: "Oeste", ritmo: 0.95 },
    { nombre: "Centro", ritmo: 0.985 }
  ];
  var NOMBRES = [
    "Ariel Montaño", "Brenda Sorich", "Camilo Arteaga", "Daniela Peñaranda", "Efraín Coca", "Fabiola Roca", "Gonzalo Iriarte", "Helen Vaca",
    "Iván Ledezma", "Jimena Barba", "Kevin Soliz", "Lorena Antelo", "Mauricio Peredo", "Nadia Cuéllar", "Óscar Urgel", "Paola Justiniano",
    "Ramiro Suárez", "Silvana Ortiz", "Tomás Aguilera", "Valeria Moscoso", "Wálter Rivero", "Ximena Áñez", "Yamil Córdova", "Adriana Melgar",
    "Boris Saucedo", "Carla Hurtado", "Diego Villarroel", "Elena Paredes", "Freddy Molina", "Gabriela Rocha", "Hugo Menacho", "Inés Calvimontes",
    "Julio Arandia", "Karen Balcázar", "Luis Orellana", "Mónica Salvatierra", "Néstor Claros", "Pamela Durán", "Rodrigo Ibáñez", "Sofía Landívar"
  ];
  var COMERCIOS_A = ["Tienda", "Minimercado", "Almacén", "Despensa", "Bodega", "Pulpería"];
  var COMERCIOS_B = ["La Esquina", "San Martín", "El Molino", "Doña Julia", "Los Tajibos", "El Trébol", "Santa Rita", "El Portón",
    "La Colmena", "Don Pedro", "El Faro", "Las Palmas", "La Estrella", "El Roble", "La Fuente", "Buen Precio", "El Ceibo", "Los Pinos"];

  function comercios(n) {
    var lista = [], vistos = {};
    while (lista.length < n) {
      var tipo = COMERCIOS_A[entero(0, COMERCIOS_A.length - 1)], propio = COMERCIOS_B[entero(0, COMERCIOS_B.length - 1)];
      if (!vistos[propio]) { vistos[propio] = true; lista.push(tipo + " " + propio); }
    }
    return lista;
  }

  /* Calendario de doce meses: diciembre de 2025 a noviembre de 2026 (hasta el corte). */
  var calendario = [];
  for (var f = new Date(Date.UTC(2025, 11, 1)); f <= new Date(Date.UTC(ANIO, MES, CORTE)); f = new Date(f.getTime() + 86400000)) {
    calendario.push(f);
  }
  var ESTACION = { 11: 1.18, 0: 0.86, 1: 0.9, 2: 0.96, 3: 0.97, 4: 1.0, 5: 0.98, 6: 1.02, 7: 1.0, 8: 1.01, 9: 1.04 };

  var vendedores = [];
  REGIONES.forEach(function (region, r) {
    var grupo = [], i;
    for (i = 0; i < 8; i++) {
      grupo.push({
        id: "v" + (r * 8 + i + 1), nombre: NOMBRES[r * 8 + i], region: region.nombre,
        meta: entero(90, 150) * 1000, desvio: entre(-0.12, 0.12)
      });
    }
    /* Centra los desvíos para que la región respete su ritmo. */
    var metaRegion = 0, desvioMedio = 0;
    grupo.forEach(function (v) { metaRegion += v.meta; desvioMedio += v.desvio * v.meta; });
    desvioMedio /= metaRegion;
    grupo.forEach(function (v) {
      var ritmo = region.ritmo + v.desvio - desvioMedio;
      /* Múltiplo de 3 para que la proyección (×25/15) sea exacta y sume sin redondeos. */
      v.venta = Math.round(v.meta * ritmo * HABILES_CORTE / HABILES_MES / 3) * 3;
      delete v.desvio;
      vendedores.push(v);
    });
  });

  vendedores.forEach(function (v) {
    v.diario = [];
    var porMes = {};
    calendario.forEach(function (fecha, i) {
      v.diario.push(0);
      if (!habil(fecha)) return;
      var clave = fecha.getUTCFullYear() * 100 + fecha.getUTCMonth();
      (porMes[clave] = porMes[clave] || []).push(i);
    });
    Object.keys(porMes).forEach(function (clave) {
      var dias = porMes[clave], mes = clave % 100, total;
      if (+clave === ANIO * 100 + MES) total = v.venta;
      else total = Math.round(v.meta * ESTACION[mes] * entre(0.88, 1.08));
      repartir(total, dias.length).forEach(function (monto, k) { v.diario[dias[k]] = monto; });
    });

    var nombres = comercios(10);
    var fechas = [18, 18, 17, 17, 16];
    v.visitas = nombres.slice(0, 5).map(function (n, i) {
      return { comercio: n, dia: fechas[i], pedido: azar() > 0.25 };
    });
    v.proximos = nombres.slice(5).map(function (n, i) {
      return { comercio: n, dia: i < 3 ? 19 : 20 };
    });
  });

  /* Mapa: ciudad esquemática en hexágonos (6 columnas, filas impares desplazadas). */
  var MASCARA = [".XXXX.", "XXXXXX", "XXXXXX", "XXXXXX", "XXXXXX", ".XXXX."];
  var zonas = [];
  MASCARA.forEach(function (fila, y) {
    fila.split("").forEach(function (c, x) {
      if (c !== "X") return;
      var centro = Math.max(0, 1 - Math.hypot(x - 2.5, y - 2.5) / 3.6);
      var potencial = Math.round(30 + 90 * centro + entre(0, 70));
      var clientes = Math.round(potencial * entre(0.08, 0.72));
      zonas.push({ id: "Zona " + (zonas.length < 9 ? "0" : "") + (zonas.length + 1), col: x, fila: y, potencial: potencial, clientes: clientes });
    });
  });

  function sumar(lista, campo) { return lista.reduce(function (s, x) { return s + x[campo]; }, 0); }
  function resumen(region) {
    var lista = region ? vendedores.filter(function (v) { return v.region === region; }) : vendedores;
    var venta = sumar(lista, "venta"), meta = sumar(lista, "meta");
    var proyeccion = venta * HABILES_MES / HABILES_CORTE;
    return { vendedores: lista, venta: venta, meta: meta, proyeccion: proyeccion, brecha: proyeccion - meta, cumplimiento: proyeccion / meta };
  }

  /* Formato en español: punto de miles y coma decimal. */
  function num(n, decimales) {
    var partes = Math.abs(n).toFixed(decimales || 0).split(".");
    partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (n < 0 && +Math.abs(n).toFixed(decimales || 0) !== 0 ? "−" : "") + partes.join(",");
  }
  var fmt = {
    num: num,
    bs: function (n) { return (n < 0 ? "−" : "") + "Bs\u00a0" + num(Math.abs(n)); },
    pct: function (x, d) { return num(x * 100, d === undefined ? 1 : d) + "\u00a0%"; },
    mes: function (m) { return MESES[m]; }
  };

  /* Globo de información compartido por los gráficos (cursor, toque y teclado). */
  var globo;
  var info = {
    mostrar: function (x, y, titulo, filas) {
      if (!globo) {
        globo = document.createElement("div");
        globo.className = "globo";
        globo.setAttribute("role", "status");
        document.body.appendChild(globo);
      }
      globo.textContent = "";
      var t = document.createElement("strong");
      t.textContent = titulo;
      globo.appendChild(t);
      filas.forEach(function (fila) {
        var p = document.createElement("span");
        p.textContent = fila;
        globo.appendChild(p);
      });
      globo.hidden = false;
      var ancho = document.documentElement.clientWidth;
      var izq = Math.min(Math.max(8, x - globo.offsetWidth / 2), ancho - globo.offsetWidth - 8);
      var arriba = y - globo.offsetHeight - 12;
      if (arriba < 8) arriba = y + 16;
      globo.style.left = (izq + window.scrollX) + "px";
      globo.style.top = (arriba + window.scrollY) + "px";
    },
    ocultar: function () { if (globo) globo.hidden = true; },
    enlazar: function (el, titulo, filas) {
      function ver(e) {
        var r = el.getBoundingClientRect();
        var x = e && e.clientX ? e.clientX : r.left + r.width / 2;
        info.mostrar(x, r.top, titulo, filas);
      }
      el.addEventListener("pointerenter", ver);
      el.addEventListener("pointerdown", ver);
      el.addEventListener("focus", function () { ver(); });
      el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") info.ocultar(); });
      el.addEventListener("blur", info.ocultar);
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("pointerdown", function (e) {
      if (!e.target.closest || !e.target.closest("[data-info]")) info.ocultar();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") info.ocultar(); });
  }

  window.Aurora = {
    anio: ANIO, mes: MES, corte: CORTE, diasMes: DIAS_MES,
    habilesCorte: HABILES_CORTE, habilesMes: HABILES_MES, habilesHasta: habilesHasta,
    regiones: REGIONES.map(function (r) { return r.nombre; }),
    vendedores: vendedores, calendario: calendario, zonas: zonas,
    resumen: resumen, fmt: fmt, info: info,
    el: function (etiqueta, atributos, texto) {
      var svg = /^(svg|g|path|line|rect|circle|text|polygon)$/.test(etiqueta);
      var n = svg ? document.createElementNS("http://www.w3.org/2000/svg", etiqueta) : document.createElement(etiqueta);
      for (var k in atributos || {}) n.setAttribute(k, atributos[k]);
      if (texto !== undefined) n.textContent = texto;
      return n;
    }
  };
})();
