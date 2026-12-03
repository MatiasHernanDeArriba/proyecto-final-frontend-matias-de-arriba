"use strict";

/* ================================================================
   Configuración
   Para usar la API de la clase, cambiá estas dos líneas:
     const API_URL = "https://fakestoreapi.com/products";
     const MONEDA = "USD";
   ================================================================ */
const API_URL = "productos.json";
const MONEDA = "ARS";
const CART_KEY = "cebador-carrito";
const MAX_CANTIDAD = 99;

const formatoPrecio = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: MONEDA,
  maximumFractionDigits: MONEDA === "ARS" ? 0 : 2,
});

/* ---------- Referencias al DOM ---------- */
const $productos = document.getElementById("productos-container");
const $contador = document.getElementById("cart-count");
const $lista = document.getElementById("carrito-lista");
const $vacio = document.getElementById("carrito-vacio");
const $total = document.getElementById("carrito-total");
const $btnVaciar = document.getElementById("vaciar-carrito");
const $btnFinalizar = document.getElementById("finalizar-compra");
const $estado = document.getElementById("estado-carrito");
const $offcanvas = document.getElementById("carrito");
const $tituloCarrito = document.getElementById("carrito-titulo");
const $modal = document.getElementById("compra-modal");
const $resumen = document.getElementById("compra-resumen");

/* ---------- Estado ---------- */
let productos = [];
let carrito = cargarCarrito();

/* ---------- Utilidades ---------- */

// Todo lo que viene de una API se escapa antes de meterlo en innerHTML (evita XSS).
const escapeHTML = (valor) =>
  String(valor).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);

function anunciar(mensaje) {
  // Se vacía y se completa después para que el lector de pantalla repita mensajes iguales.
  $estado.textContent = "";
  setTimeout(() => { $estado.textContent = mensaje; }, 50);
}

/* ================================================================
   Persistencia del carrito (localStorage)
   ================================================================ */
function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(guardado)) return [];
    // Se descartan datos corruptos o editados a mano.
    return guardado
      .filter((i) => Number.isFinite(i?.id) && Number.isFinite(i?.price)
        && Number.isInteger(i?.cantidad) && i.cantidad > 0)
      .map((i) => ({ ...i, cantidad: Math.min(i.cantidad, MAX_CANTIDAD) }));
  } catch {
    return [];
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(carrito));
  } catch (error) {
    // Modo privado o cuota llena: el carrito sigue funcionando, solo que sin persistir.
    console.warn("No se pudo guardar el carrito:", error);
  }
}

/* ================================================================
   Productos (fetch + async/await)
   ================================================================ */
async function cargarProductos() {
  $productos.setAttribute("aria-busy", "true");
  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) throw new Error(`Error de servidor: ${respuesta.status}`);
    productos = await respuesta.json();
    renderProductos();
  } catch (error) {
    console.error("Error al obtener productos:", error);
    const pistaLocal = location.protocol === "file:"
      ? "<p class=\"small\">Estás abriendo el archivo directo: usá Live Server o un servidor local.</p>"
      : "";
    $productos.innerHTML = `
      <div class="alert alert-danger w-100" role="alert">
        <p class="mb-2">No pudimos cargar los productos. Probá de nuevo en unos minutos.</p>
        ${pistaLocal}
        <button type="button" class="btn btn-outline-danger btn-sm" data-reintentar>Reintentar</button>
      </div>`;
  } finally {
    $productos.setAttribute("aria-busy", "false");
  }
}

function renderProductos() {
  $productos.innerHTML = productos.map((p) => {
    const titulo = escapeHTML(p.title);
    return `
      <article class="card">
        <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.alt ?? p.title)}"
             width="400" height="500" loading="lazy">
        <h3>${titulo}</h3>
        <p class="descripcion">${escapeHTML(p.description ?? "")}</p>
        <p class="precio">${formatoPrecio.format(p.price)}</p>
        <button type="button" class="btn btn-cebador btn-sm" data-agregar="${Number(p.id)}">
          <span class="btn-texto">Agregar al carrito</span><span class="visually-hidden">: ${titulo}</span>
        </button>
      </article>`;
  }).join("");
}

/* ================================================================
   Carrito: lógica
   ================================================================ */
const totalUnidades = () => carrito.reduce((suma, i) => suma + i.cantidad, 0);
const totalPrecio = () => carrito.reduce((suma, i) => suma + i.price * i.cantidad, 0);

function agregarAlCarrito(id) {
  const producto = productos.find((p) => p.id === id);
  if (!producto) return null;

  const existente = carrito.find((i) => i.id === id);
  if (existente) {
    existente.cantidad = Math.min(existente.cantidad + 1, MAX_CANTIDAD);
  } else {
    // Se guarda una copia con lo necesario: el carrito no depende de volver a pedir la API.
    carrito.push({
      id: producto.id,
      title: producto.title,
      price: producto.price,
      image: producto.image,
      alt: producto.alt ?? producto.title,
      cantidad: 1,
    });
  }
  guardarCarrito();
  renderCarrito();
  return producto;
}

function cambiarCantidad(id, nuevaCantidad) {
  const item = carrito.find((i) => i.id === id);
  if (!item) return;
  const valida = Number.isFinite(nuevaCantidad) ? Math.trunc(nuevaCantidad) : 1;
  item.cantidad = Math.min(Math.max(valida, 1), MAX_CANTIDAD);
  guardarCarrito();
}

function quitarDelCarrito(id) {
  carrito = carrito.filter((i) => i.id !== id);
  guardarCarrito();
}

/* ================================================================
   Carrito: render
   ================================================================ */
function renderCarrito() {
  $contador.textContent = totalUnidades();
  $total.textContent = formatoPrecio.format(totalPrecio());

  const vacio = carrito.length === 0;
  $vacio.hidden = !vacio;
  $btnVaciar.disabled = vacio;
  $btnFinalizar.disabled = vacio;

  $lista.innerHTML = carrito.map((i) => {
    const titulo = escapeHTML(i.title);
    return `
      <li class="carrito-item">
        <img src="${escapeHTML(i.image)}" alt="" width="64" height="64">
        <div>
          <p class="carrito-titulo">${titulo}</p>
          <p class="carrito-unitario">${formatoPrecio.format(i.price)} c/u</p>
          <div class="carrito-controles">
            <div class="cantidad-grupo" role="group" aria-label="Cantidad de ${titulo}">
              <button type="button" class="btn btn-outline-secondary btn-sm"
                      data-accion="restar" data-id="${i.id}"
                      aria-label="Restar una unidad de ${titulo}" ${i.cantidad <= 1 ? "disabled" : ""}>−</button>
              <input type="number" class="form-control form-control-sm cantidad-input"
                     data-id="${i.id}" value="${i.cantidad}" min="1" max="${MAX_CANTIDAD}"
                     aria-label="Cantidad de ${titulo}">
              <button type="button" class="btn btn-outline-secondary btn-sm"
                      data-accion="sumar" data-id="${i.id}"
                      aria-label="Sumar una unidad de ${titulo}" ${i.cantidad >= MAX_CANTIDAD ? "disabled" : ""}>+</button>
            </div>
            <strong class="carrito-subtotal">${formatoPrecio.format(i.price * i.cantidad)}</strong>
            <button type="button" class="btn btn-link btn-sm text-danger p-0"
                    data-accion="quitar" data-id="${i.id}"
                    aria-label="Quitar ${titulo} del carrito">Quitar</button>
          </div>
        </div>
      </li>`;
  }).join("");
}

// Al re-renderizar se pierde el elemento enfocado; esto devuelve el foco a quien usa teclado.
function restaurarFoco(id, accion) {
  const destino =
    $lista.querySelector(`[data-accion="${accion}"][data-id="${id}"]:not(:disabled)`)
    ?? $lista.querySelector(`[data-accion="sumar"][data-id="${id}"]`)
    ?? $lista.querySelector("[data-accion=\"quitar\"]")
    ?? $tituloCarrito;
  destino.focus();
}

/* ================================================================
   Carrito: eventos
   ================================================================ */
function feedbackAgregado(boton) {
  const texto = boton.querySelector(".btn-texto");
  texto.textContent = "¡Agregado!";
  clearTimeout(boton._timer);
  boton._timer = setTimeout(() => { texto.textContent = "Agregar al carrito"; }, 1200);
}

$productos.addEventListener("click", (e) => {
  if (e.target.closest("[data-reintentar]")) {
    $productos.innerHTML = "";
    cargarProductos();
    return;
  }
  const boton = e.target.closest("[data-agregar]");
  if (!boton) return;
  const producto = agregarAlCarrito(Number(boton.dataset.agregar));
  if (producto) {
    feedbackAgregado(boton);
    anunciar(`${producto.title} agregado al carrito. Total de productos: ${totalUnidades()}.`);
  }
});

$lista.addEventListener("click", (e) => {
  const boton = e.target.closest("[data-accion]");
  if (!boton) return;
  const id = Number(boton.dataset.id);
  const accion = boton.dataset.accion;
  const item = carrito.find((i) => i.id === id);
  if (!item) return;

  if (accion === "sumar") cambiarCantidad(id, item.cantidad + 1);
  if (accion === "restar") cambiarCantidad(id, item.cantidad - 1);
  if (accion === "quitar") {
    quitarDelCarrito(id);
    anunciar(`${item.title} quitado del carrito.`);
  }
  renderCarrito();
  restaurarFoco(id, accion);
});

// "change" (no "input"): se aplica al terminar de editar, así se puede borrar y reescribir el número.
$lista.addEventListener("change", (e) => {
  const input = e.target.closest(".cantidad-input");
  if (!input) return;
  const id = Number(input.dataset.id);
  cambiarCantidad(id, Number(input.value));
  renderCarrito();
  $lista.querySelector(`.cantidad-input[data-id="${id}"]`)?.focus();
});

$btnVaciar.addEventListener("click", () => {
  carrito = [];
  guardarCarrito();
  renderCarrito();
  anunciar("Carrito vaciado.");
  $tituloCarrito.focus();
});

$btnFinalizar.addEventListener("click", () => {
  if (carrito.length === 0) return;

  // Compra simulada: se arma el resumen, se vacía el carrito y se muestra la confirmación.
  const codigo = `CEB-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const filas = carrito.map((i) =>
    `<li>${i.cantidad} × ${escapeHTML(i.title)} — ${formatoPrecio.format(i.price * i.cantidad)}</li>`
  ).join("");
  $resumen.innerHTML = `
    <p>Tu pedido <strong>${codigo}</strong> fue registrado (es una simulación, no se cobró nada).</p>
    <ul>${filas}</ul>
    <p class="fw-bold mb-0">Total: ${formatoPrecio.format(totalPrecio())}</p>`;

  carrito = [];
  guardarCarrito();
  renderCarrito();

  // El modal se abre cuando el carrito terminó de cerrarse, para no pelear por el foco.
  $offcanvas.addEventListener("hidden.bs.offcanvas", () => {
    bootstrap.Modal.getOrCreateInstance($modal).show();
  }, { once: true });
  bootstrap.Offcanvas.getOrCreateInstance($offcanvas).hide();
});

/* ================================================================
   Formulario de contacto: validación + envío a Formspree
   ================================================================ */
const $form = document.getElementById("form-contacto");
const $feedback = document.getElementById("form-feedback");
const $enviar = document.getElementById("form-enviar");

// Cada regla devuelve true si es válido o el mensaje de error si no.
const reglas = {
  nombre: (v) => v.trim().length >= 2 || "Ingresá tu nombre (mínimo 2 caracteres).",
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
    || "Ingresá un correo válido, por ejemplo nombre@dominio.com.",
  mensaje: (v) => v.trim().length >= 10 || "Contanos un poco más (mínimo 10 caracteres).",
};

function validarCampo(campo) {
  const resultado = reglas[campo.name](campo.value);
  const valido = resultado === true;
  campo.classList.toggle("is-invalid", !valido);
  campo.setAttribute("aria-invalid", String(!valido));
  document.getElementById(`${campo.id}-error`).textContent = valido ? "" : resultado;
  return valido;
}

const campos = Object.keys(reglas).map((nombre) => $form.elements[nombre]);

// Se valida al salir de cada campo y, una vez marcado como inválido, mientras se corrige.
campos.forEach((campo) => {
  campo.addEventListener("blur", () => { if (campo.value !== "") validarCampo(campo); });
  campo.addEventListener("input", () => {
    if (campo.classList.contains("is-invalid")) validarCampo(campo);
  });
});

function mostrarFeedback(tipo, mensaje) {
  $feedback.innerHTML = `<div class="alert alert-${tipo} mb-0" role="alert">${escapeHTML(mensaje)}</div>`;
}

$form.addEventListener("submit", async (e) => {
  e.preventDefault();
  $feedback.innerHTML = "";

  const resultados = campos.map(validarCampo); // se validan todos para mostrar todos los errores
  if (resultados.includes(false)) {
    campos.find((c) => c.classList.contains("is-invalid")).focus();
    return;
  }

  if ($form.action.includes("TU_ID_DE_FORMSPREE")) {
    console.warn("Falta reemplazar TU_ID_DE_FORMSPREE en el action del formulario.");
    mostrarFeedback("warning", "El formulario todavía no está conectado a Formspree.");
    return;
  }

  $enviar.disabled = true;
  $enviar.textContent = "Enviando…";
  try {
    const respuesta = await fetch($form.action, {
      method: "POST",
      body: new FormData($form),
      headers: { Accept: "application/json" },
    });
    if (!respuesta.ok) throw new Error(`Formspree respondió ${respuesta.status}`);
    $form.reset();
    campos.forEach((c) => c.removeAttribute("aria-invalid"));
    mostrarFeedback("success", "¡Mensaje enviado! Te respondemos en el día.");
  } catch (error) {
    console.error("Error al enviar el formulario:", error);
    mostrarFeedback("danger", "No pudimos enviar tu mensaje. Probá de nuevo en unos minutos.");
  } finally {
    $enviar.disabled = false;
    $enviar.textContent = "Enviar mensaje";
  }
});

/* ---------- Inicio ---------- */
renderCarrito();
cargarProductos();
