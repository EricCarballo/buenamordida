<div align="center">

<img src="src/assets/logo/insignia.png" alt="Buena Mordida" width="140" />

# Buena Mordida

**Barra de snacks para todo tipo de eventos en Navojoa, Sonora.**

Landing page para que quien entre sepa en segundos dónde poner la barra de snacks y para qué evento, y agende por WhatsApp.

[Ver la web](https://www.buenamordida.com) · [WhatsApp](https://wa.me/526421076638) · [Instagram](https://www.instagram.com/snack.buenamordida)

</div>

![Portada de Buena Mordida en escritorio](docs/capturas/portada.jpg)

---

## Contenido

- [Cómo se ve](#cómo-se-ve)
- [Qué tiene](#qué-tiene)
- [Tecnología](#tecnología)
- [Empezar](#empezar)
- [Estructura](#estructura)
- [Cómo editar](#cómo-editar)
- [Fotos y video](#fotos-y-video)
- [Publicar](#publicar)
- [Calidad](#calidad)
- [Pendientes](#pendientes)

---

## Cómo se ve

### Escritorio

| Pantalla de carga | Frase que se colorea con el scroll |
|:---:|:---:|
| ![Pantalla de carga con el logo](docs/capturas/carga.jpg) | ![Frase de por qué agendar](docs/capturas/frase.jpg) |
| **Tipos de evento** | **Menú con la línea que se dibuja** |
| ![Tarjetas de eventos](docs/capturas/eventos.jpg) | ![Menú de vasitos](docs/capturas/menu.jpg) |
| **Paquetes** | **Footer** |
| ![Paquetes y precios](docs/capturas/paquetes.jpg) | ![Footer amarillo con el logo gigante](docs/capturas/footer.jpg) |

### Celular

La web está hecha primero para celular, que es desde donde entra casi toda la gente.

| Portada | Por qué agendar | Eventos | Footer |
|:---:|:---:|:---:|:---:|
| ![Portada en celular](docs/capturas/celular-portada.jpg) | ![Frase en celular](docs/capturas/celular-frase.jpg) | ![Eventos en celular](docs/capturas/celular-eventos.jpg) | ![Footer en celular](docs/capturas/celular-footer.jpg) |

> Los recuadros color arena con el texto "Falta: …" son los lugares donde van las fotos reales. Ver [Fotos y video](#fotos-y-video).

---

## Qué tiene

| Sección | Qué pasa al bajar |
|---|---|
| **Pantalla de carga** | Se dibuja un círculo, aparece la mascota y dos franjas curvas barren la pantalla para descubrir la portada. |
| **Portada por capas** | Trazos, título, píldoras, mascota y vasitos se mueven a distinta velocidad. |
| **Cinta curva** | Los tipos de evento corren sobre una banda amarilla curva y se aceleran con el scroll. |
| **Por qué agendar** | La frase se queda fija y cada palabra se llena de tinta mientras bajas. |
| **Galería** | Fotos de la barra, los vasitos y un video, deslizándose de lado. |
| **Eventos** | Seis tarjetas. Cada una abre WhatsApp con un mensaje ya escrito para ese evento. |
| **Menú** | Una línea amarilla se dibuja y va pasando por cada vasito. |
| **Opiniones** | Reseñas de clientes. Se oculta sola si todavía no hay. |
| **Paquetes** | Tres paquetes con botón directo a WhatsApp. |
| **Preguntas** | Preguntas frecuentes que se abren y cierran. |
| **Footer** | Bloque amarillo con contacto y "Buena Mordida" en grande. |

Con la opción del sistema **"reducir movimiento"** activada no hay pantalla de carga ni animaciones, y todo el contenido se ve completo.

---

## Tecnología

| | |
|---|---|
| [Astro 6](https://astro.build) | Página estática: carga rápido y Google la lee completa. |
| TypeScript | Tipado estricto. |
| [Tailwind CSS v4](https://tailwindcss.com) | Colores, tipografía y espacios como tokens en `src/estilos/global.css`. |
| [GSAP](https://gsap.com) | ScrollTrigger, SplitText y DrawSVG para las animaciones con scroll. |
| [Lenis](https://lenis.darkroom.engineering) | Scroll suave. |
| `astro:assets` | Convierte las fotos a AVIF/WebP en varios tamaños. |
| `@astrojs/sitemap` | Genera el sitemap para Google. |

Colores de la marca (solo tema claro):

| Crema | Tinta | Amarillo | Arena |
|:---:|:---:|:---:|:---:|
| `#FFFCF0` | `#19191A` | `#FFC23D` | `#F9EFE2` |

---

## Empezar

Necesitas **Node.js 22.12 o más nuevo**.

```bash
npm install
npm run dev       # http://localhost:4321, se actualiza al guardar
npm run build     # genera la web final en dist/
npm run preview   # sirve dist/ para revisarla
npm run check     # revisa tipos y errores
```

---

## Estructura

Cada carpeta tiene una sola responsabilidad.

```text
src/
├── assets/                 # Fotos, logo y video (se optimizan solos)
├── datos/                  # Textos y números del negocio
│   ├── negocio.ts          #   nombre, WhatsApp, Instagram, mensajes
│   ├── eventos.ts          #   los 6 tipos de evento
│   ├── menu.ts             #   vasitos del menú
│   ├── paquetes.ts         #   paquetes y precios
│   ├── preguntas.ts        #   preguntas frecuentes
│   ├── opiniones.ts        #   reseñas de clientes
│   └── galeria.ts          #   fotos de la galería
├── componentes/
│   ├── layout/             # Cabecera y pantalla de carga
│   ├── secciones/          # Una sección de la página por archivo
│   ├── seo/                # Meta etiquetas y datos estructurados para Google
│   └── ui/                 # Botón, flecha, foto y video
├── animaciones/            # Un efecto por archivo; iniciar.ts los arranca
├── layouts/                # Plantilla base de la página
├── estilos/global.css      # Tokens de color, tipografía y estilos base
└── pages/                  # index, 404 y robots.txt
public/                     # Íconos, imagen para compartir y fuentes
```

---

## Cómo editar

Los textos no están regados por el código: están en `src/datos/`. Los que todavía faltan van entre corchetes, por ejemplo `[Respuesta]` o `[$ precio]`.

- **WhatsApp, Instagram o ciudad:** `src/datos/negocio.ts`.
- **Menú, paquetes, preguntas, opiniones:** su archivo en `src/datos/`.
- **Preguntas frecuentes:** en cuanto una respuesta deja de estar entre corchetes, también se publica para Google (datos estructurados `FAQPage`).
- **Dirección del sitio:** `https://www.buenamordida.com`, definida en `astro.config.mjs`. Si cambia, se puede sobrescribir con la variable `SITE_URL` (en Vercel: *Settings → Environment Variables*).

---

## Fotos y video

Sube los archivos a `src/assets/` con estos nombres. Sirve `.jpg`, `.png`, `.webp` o `.avif`, y `.mp4` para el video. En cuanto el archivo existe, la foto aparece en su lugar.

| Archivo | Dónde sale |
|---|---|
| `vasitos/vasito-portada-1`, `vasitos/vasito-portada-2` | Portada (PNG sin fondo) |
| `barra/barra-1`, `barra/barra-2`, `galeria/invitados`, `vasitos/vasito-cerca` | Galería |
| `videos/montaje.mp4` | Galería (video) |
| `eventos/boda`, `eventos/xv`, `eventos/cumpleanos`, `eventos/bautizo`, `eventos/graduacion`, `eventos/empresa` | Tarjetas de eventos |
| `vasitos/vasito-1` … `vasitos/vasito-4` | Menú |
| `opiniones/cliente-1` … `opiniones/cliente-3` | Opiniones |

---

## Publicar

La web está en **Vercel** y se ve en **[www.buenamordida.com](https://www.buenamordida.com)**. Cada `git push` a `main` la vuelve a publicar sola.

El dominio está registrado en **Cloudflare**, con los registros DNS apuntando a Vercel en modo *DNS only* (nube gris). `buenamordida.com` redirige a `www.buenamordida.com`.

---

## Calidad

Medido con Lighthouse en celular y escritorio:

| Accesibilidad | Buenas prácticas | SEO |
|:---:|:---:|:---:|
| 100 | 100 | 100 |

En un celular simulado lento (CPU 4× más lento, 4G), la portada termina de cargar en **1.0 s** y nada se mueve de lugar mientras carga (CLS 0).

También incluye:
- enlace "Saltar al contenido";
- foco visible con teclado;
- botones de al menos 44 px;
- textos con contraste suficiente;
- versión sin animaciones para quien lo pide;
- sitemap, `robots.txt` y datos estructurados de negocio de comida.

---

## Pendientes

- [ ] Fotos y video reales ([lista](#fotos-y-video)).
- [ ] Textos del menú, paquetes, preguntas y reseñas reales.
- [ ] Licencias web de las tipografías MD Nichrome y Neue Montreal. Mientras tanto se usan Bricolage Grotesque e Inter Tight (gratuitas).
- [x] Dominio propio: buenamordida.com.

El brief completo del proyecto está en [BRIEF.md](BRIEF.md).
