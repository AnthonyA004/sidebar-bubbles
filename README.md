# Sidebar Bubbles (beta)

Plugin para **Cider 4** (PluginKit v4), por Tony_Mix_Oreo.

> **Esto es una beta, no un producto terminado.** Es una propuesta de estilo: úsala tal cual, cámbiala o toma las partes que te sirvan como base para tu propio diseño.

![Mi espacio](docs/1-inicio.jpg)

| Menú completo | Solo letra |
|---|---|
| ![Menú completo](docs/2-menu.jpg) | ![Solo letra](docs/3-letra.jpg) |
| **Tu semana** | **Tu constelación** |
| ![Tu semana](docs/4-semana.jpg) | ![Tu constelación](docs/5-constelacion.jpg) |

*Imágenes de una demostración con artistas, portadas y letras inventados; en Cider, el menú y el reproductor son los suyos.*

## Qué hace

- **Barra de burbujas:** la barra lateral se encoge a una columna con las portadas de tus álbumes y listas. "Más" abre el menú completo y "Menos" vuelve a las burbujas.
- **Ambientes** para toda la app: Portada (el color de lo que suena), Noche, Grafito, Cielo azul o el fondo normal de Cider.
- **Mi espacio**, una página propia (botón ✦):
  - clic en la portada de inicio para ampliarla
  - tu frase o firma, con tipografía y brillo a elegir
  - letra en vivo y un modo solo letra a pantalla completa, palabra por palabra
  - tu imagen o GIF, y acceso al videoclip cuando la canción lo tiene
  - tu semana: minutos, artistas, géneros y horas
  - tu constelación: cada artista es una estrella
  - tu recorrido: tus últimos álbumes, con la portada llenando el cuadro y sus canciones a un clic

El ambiente, las estrellas y el visualizador se cambian en **Mi espacio → Personalizar**.

## Lo que aún falla o falta

- Al pulsar "Más" o "Menos", cambiar de ambiente o desplazarse puede verse un parpadeo muy breve de vez en cuando.
- El botón del videoclip no se ha probado con una canción que tenga video.
- La interfaz está solo en español.
- Solo se ha probado en Windows, en una computadora.

## Úsalo como base

El código está en `src/`:

- `main.ts`: barra de burbujas y su animación
- `sky.ts`: ambientes de fondo
- `space.ts` y `space.css.ts`: página Mi espacio
- `lyrics.ts`: letra sincronizada
- `constellation.ts`, `viz.ts` e `history.ts`: constelación, visualizador e historial

La licencia es MIT: puedes copiarlo, modificarlo y publicar tu versión, conservando el aviso de licencia.

## Privacidad

El historial de escucha y tu imagen se guardan solo dentro de la carpeta del plugin en Cider. No se envían a ningún sitio.

## Instalación manual

1. En Cider: Configuración → Extensiones → Plugins → menú ⋯ → abrir la carpeta AppData.
2. Copia la carpeta `dev.tonymixoreo.sidebar-bubbles` dentro de `plugins`.
3. Reinicia Cider y activa el plugin en Extensiones.

## Compilar

```
npm install
npm run check
npm run build
```

---

**English:** beta, meant as a style you can use or build on, not a finished product. A Cider 4 plugin that turns the sidebar into album-art bubbles, adds app-wide backgrounds, and a personal page with immersive synced lyrics, weekly stats, an artist constellation and your recent albums. The interface is in Spanish.

Proyecto de aficionado, sin relación con Cider, Apple ni ninguna otra marca.
