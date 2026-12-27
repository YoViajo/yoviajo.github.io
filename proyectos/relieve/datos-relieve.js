/* Comercios ficticios del relieve de ventas. Generador y semilla propios: se carga después
   de datos.js, usa su ciudad y su calendario y no consume su azar. */
(function () {
  "use strict";
  var A = window.Aurora;
  var SEMILLA = 7303;
  var estado = SEMILLA;
  function azar() {
    estado = (estado + 0x6D2B79F5) | 0;
    var t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function entre(a, b) { return a + (b - a) * azar(); }
  function normal() { return Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar()); }
  function elegir(lista) { return lista[Math.floor(azar() * lista.length)]; }

  var RUBROS = ["Tienda de barrio", "Puesto de mercado", "Restaurante"];
  var TIPOS = [["Tienda", "Minimercado", "Almacén", "Despensa", "Pulpería"], ["Puesto", "Caseta"], ["Restaurante", "Pensión", "Comedor", "Fonda"]];
  var PROPIOS = ["La Esquina", "San Martín", "El Molino", "Doña Julia", "Los Tajibos", "El Trébol", "Santa Rita", "El Portón",
    "La Colmena", "Don Pedro", "El Faro", "Las Palmas", "La Estrella", "El Roble", "La Fuente", "Buen Precio", "El Ceibo", "Los Pinos",
    "El Toborochi", "La Pascana", "Doña Elvira", "Don Lucho", "El Cántaro", "La Ramada"];
  /* Historia intencional: una zona llena de puestos que compran poco y cinco que compran mucho. */
  var ZONA_MERCADO = "Zona 26";
  var ZONAS_FUERTES = { "Zona 04": 2.4, "Zona 08": 2.5, "Zona 14": 2.8, "Zona 20": 2.9, "Zona 21": 2.3 };
  var FACTOR_RUBRO = [1, 0.55, 1.7];
  var RODILLA = 60000, MARGEN = 55000, MINIMO = 120; /* Bs por comercio en doce meses */

  /* Ciudad en unidades de dibujo: hexágonos de lado 100; el norte es "y" positivo. */
  var LADO = 100, ANCHO = LADO * Math.sqrt(3);
  A.zonas.forEach(function (z) {
    z.cx = ANCHO * (z.col + 0.5 + (z.fila % 2) * 0.5 - 3.25);
    z.cy = -LADO * (1 + 1.5 * z.fila - 4.75);
  });

  /* Puntos de una retícula dentro del hexágono, dejando libre la franja sur para el nombre. */
  function reticula(paso) {
    var puntos = [], margen = 7, apotema = ANCHO / 2 - margen;
    for (var y = -LADO; y <= LADO; y += paso) {
      for (var x = -ANCHO / 2 + (paso / 2); x <= ANCHO / 2; x += paso) {
        var u = Math.abs(x), v = Math.abs(u * 0.5 - y * Math.sqrt(3) / 2), w = Math.abs(u * 0.5 + y * Math.sqrt(3) / 2);
        if (u <= apotema && v <= apotema && w <= apotema && y > -LADO * 0.52) puntos.push([x, y]);
      }
    }
    return puntos;
  }

  var comercios = [], pasoMinimo = Infinity;
  A.zonas.forEach(function (z) {
    var paso = 34;
    while (reticula(paso).length < z.clientes) paso -= 0.25;
    pasoMinimo = Math.min(pasoMinimo, paso);
    var libres = reticula(paso);
    var mezcla = z.id === ZONA_MERCADO ? [0.16, 0.81] : [entre(0.52, 0.68), entre(0.18, 0.3)];
    var factorZona = z.id === ZONA_MERCADO ? 0.55 : ZONAS_FUERTES[z.id] || entre(0.55, 1.05);
    for (var i = 0; i < z.clientes; i++) {
      var p = libres.splice(Math.floor(azar() * libres.length), 1)[0];
      var r = azar(), rubro = r < mezcla[0] ? 0 : r < mezcla[0] + mezcla[1] ? 1 : 2;
      var n = comercios.length + 1, codigo = ("000" + n).slice(-4);
      comercios.push({
        id: "c" + codigo, nombre: elegir(TIPOS[rubro]) + " " + elegir(PROPIOS) + " (C-" + codigo + ")",
        zona: z.id, rubro: RUBROS[rubro], x: z.cx + p[0] + entre(-0.5, 0.5), y: z.cy + p[1] + entre(-0.5, 0.5),
        peso: Math.exp(1.34 * normal()) * FACTOR_RUBRO[rubro] * factorZona
      });
    }
  });

  /* La forma del reparto (mínimo, rodilla, pedidos y antigüedad) se calcula sobre las ventas de doce meses
     de los vendedores de Centro; al final se escala al total de la empresa, que es el del tablero. */
  function doceMeses(lista) {
    return lista.reduce(function (s, v) { return s + v.diario.reduce(function (a, b) { return a + b; }, 0); }, 0);
  }
  var total = doceMeses(A.vendedores.filter(function (v) { return v.region === "Centro"; }));
  /* Escala los pesos al total respetando el mínimo y el tope de cada comercio. */
  var bajo = 0, alto = total;
  /* Sobre la rodilla la compra crece cada vez menos: no hay un comercio que aplaste a los demás
     ni varios empatados en un tope. */
  function monto(c, k) {
    var m = c.peso * k;
    if (m > RODILLA) m = RODILLA + MARGEN * (1 - Math.exp((RODILLA - m) / MARGEN));
    return Math.max(MINIMO, m);
  }
  for (var it = 0; it < 80; it++) {
    var k = (bajo + alto) / 2;
    if (comercios.reduce(function (s, c) { return s + monto(c, k); }, 0) > total) alto = k; else bajo = k;
  }
  var repartido = 0;
  comercios.forEach(function (c) { var m = monto(c, bajo); c.venta = Math.floor(m); c.resto = m - c.venta; repartido += c.venta; });
  comercios.slice().sort(function (a, b) { return b.resto - a.resto; }).slice(0, total - repartido).forEach(function (c) { c.venta += 1; });

  comercios.forEach(function (c) {
    c.pedidos = Math.max(1, Math.round(entre(7, 34) * Math.pow(c.venta / 8000, 0.4)));
    c.antiguedad = Math.min(60, Math.max(1, Math.round(entre(1, 46) + 9 * Math.log(1 + c.venta / 6000))));
    delete c.peso;
  });

  /* Escala cada venta al total de todos los vendedores; la suma queda exacta. */
  var empresa = doceMeses(A.vendedores), factor = empresa / total;
  repartido = 0;
  comercios.forEach(function (c) { var m = c.venta * factor; c.venta = Math.floor(m); c.resto = m - c.venta; repartido += c.venta; });
  comercios.slice().sort(function (a, b) { return b.resto - a.resto; }).slice(0, empresa - repartido).forEach(function (c) { c.venta += 1; });
  comercios.forEach(function (c) { delete c.resto; });
  total = empresa;

  function sumar(lista, campo) { return lista.reduce(function (s, x) { return s + x[campo]; }, 0); }
  var porZona = A.zonas.map(function (z) {
    var lista = comercios.filter(function (c) { return c.zona === z.id; });
    var venta = sumar(lista, "venta"), pedidos = sumar(lista, "pedidos");
    return { id: z.id, comercios: lista.length, venta: venta, parteComercios: lista.length / comercios.length, parteVenta: venta / total, pedidoPromedio: venta / pedidos };
  });
  var orden = comercios.slice().sort(function (a, b) { return b.venta - a.venta || (a.id < b.id ? -1 : 1); });
  var decima = orden.slice(0, Math.round(comercios.length / 10));
  var rezagada = porZona.filter(function (z) { return z.comercios >= 80; })
    .sort(function (a, b) { return a.parteVenta / a.parteComercios - b.parteVenta / b.parteComercios; })[0];
  var cinco = porZona.slice().sort(function (a, b) { return b.venta - a.venta; }).slice(0, 5);

  A.relieve = {
    comercios: comercios,
    ladoMaximo: pasoMinimo - 2, /* dos barras vecinas no llegan a tocarse */
    hallazgos: {
      comercios: comercios.length, venta: total,
      porZona: porZona,
      diezMayores: orden.slice(0, 10).map(function (c) { return c.id; }),
      decima: decima.map(function (c) { return c.id; }),
      parteDecima: sumar(decima, "venta") / total,
      zona: rezagada,
      cinco: cinco.map(function (z) { return z.id; }),
      parteCinco: sumar(cinco, "venta") / total
    }
  };
})();
