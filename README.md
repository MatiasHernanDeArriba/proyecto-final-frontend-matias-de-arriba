# Cebador

Ecommerce de yerba, mates y bombillas. Proyecto final del curso Front-End JS (Talento Tech): una tienda que carga sus productos con `fetch`, permite armar un carrito que se guarda en `localStorage` y simular la compra.

## Sitio publicado

🔗 [Ver sitio publicado](https://matiashernandearriba.github.io/proyecto-final-frontend-matias-de-arriba/)

<img width="1342" height="589" alt="image" src="https://github.com/user-attachments/assets/56f07b8f-3d3c-4b8b-9cdc-356ccdc6c39d" />


## Qué incluye

- **Productos desde una API:** se piden con `fetch` + `async/await`, con manejo de errores (`response.ok`, mensaje al usuario y botón para reintentar).
- **Carrito dinámico:** agregar desde las cards, contador en el header, editar cantidades, quitar productos, vaciar y total actualizado en tiempo real.
- **Persistencia:** el carrito se guarda en `localStorage` y sobrevive a recargar o cerrar la página.
- **Compra simulada:** resumen del pedido en un modal (no se cobra nada).
- **Formulario de contacto:** validación con JavaScript (campos requeridos y formato de correo) y envío con Formspree.
- **Diseño responsivo:** Bootstrap 5 + Flexbox (productos) + Grid (reseñas) + media queries (contacto).
- **Accesibilidad y SEO:** HTML semántico, `alt` en imágenes, enlace "Saltar al contenido", foco visible, carrito y formulario usables con teclado, anuncios para lectores de pantalla, metaetiquetas y Open Graph.

## Tecnologías

HTML5, CSS3, JavaScript (ES2023), Bootstrap 5.3, Google Fonts, Formspree y GitHub Pages.

## Cómo correrlo en local

Como los productos se piden con `fetch`, **no funciona abriendo `index.html` con doble clic**: hace falta un servidor local.

1. Clonar el repositorio.
2. Abrir la carpeta en VS Code e iniciar la extensión **Live Server** (clic derecho en `index.html` > *Open with Live Server*).

## Fuente de los productos

Los productos están en `productos.json` y se consumen con `fetch` desde `script.js`. Para usar otra API (por ejemplo FakeStore API) alcanza con cambiar `API_URL` y `MONEDA` al principio de `script.js`; el formato esperado es `id`, `title`, `price`, `image` y, opcionalmente, `description` y `alt`.

## Estructura

```
├── index.html
├── styles.css
├── script.js
├── productos.json
├── img/            # imágenes JPG de los productos y SVG del favicon
└── README.md
```
