# Zum Zum — Landing institucional

Landing pública de la **Asociación Cultural, Social y Deportiva Zum Zum**, construida
para el ecosistema [Libres Cobros](https://libres-cobros.vercel.app). Sitio estático
(sin build ni dependencias): el contenido lo consume de la API pública de la plataforma
al cargar.

## Estructura

| Archivo | Qué contiene |
|---|---|
| `index.html` | Estructura: header, hero publicitario, eventos, historia, autoridades, contactos y footer |
| `styles.css` | Diseño responsive, tema claro/oscuro y colores de marca |
| `app.js` | Consulta la API y renderiza cada sección según la configuración |
| `config.js` | **Único archivo a editar**: `apiBase` (URL de la plataforma) y `slug` de la institución |

## Cómo funciona

```
Landing (estática)  ──GET──►  /api/public/landing/<slug>   (Libres Cobros)
                                    ▲
Panel de administración  ──PATCH──┘  (portada, eventos, autoridades,
                                     contactos, historia, apariencia)
```

- **Contenido**: se administra desde la plataforma en `Panel → Landing` de la
  institución (portada con imagen y CTA, eventos con flyer, autoridades, contactos
  por área, historia y apariencia).
- **Colores y logo**: llegan desde la configuración de la institución — el sitio se
  pinta con la marca de cada club automáticamente.
- **Links**: el footer linkea al portal de socios (`/pagos/<slug>`) y a la
  administración de la plataforma (`/login`).

## Desarrollo local

```js
// config.js
apiBase: 'http://localhost:3000',  // o la URL donde corra la plataforma
```

Cualquier servidor estático sirve, por ejemplo: `npx serve .`

## Publicar

Es un sitio estático: subir esta carpeta a cualquier hosting (Vercel, Netlify, un
dominio propio del club) sin cambios de código. Si la plataforma cambia de URL,
actualizá `config.js`.
