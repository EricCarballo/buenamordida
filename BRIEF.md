# BRIEF: Landing page de Buena Mordida

Barra de snacks para eventos en Navojoa, Sonora, para todo tipo de eventos.

**Es la web donde ya sabes dónde puedes poner la barra de snacks y para qué evento.**

---

## 1. Qué tiene que sentir quien entra

- **Tres palabras:** asombro, antojo, confianza.
- **Escena:** "ya sé dónde puedo poner la barra de snacks y para qué evento".
- Que se asombre por la modernidad de la web y de inmediato quiera agendar su evento con nosotros.

## 2. Qué recorrido hace al bajar

Lo que dijiste:
- Al inicio de la landing, mostrar nombre con logo.
- Mientras va bajando, que vaya cargando la información: el porqué agendar con nosotros, tipo de eventos, menú, fotos de eventos, fotos de la barra de snacks, fotos de los vasitos preparados, etc., precios, contacto, redes sociales y al final el footer.
- La distribución me la dejaste a mí.

Orden propuesto:
1. Nombre y logo
2. La barra montada (foto grande)
3. Tipos de eventos
4. Menú y vasitos preparados
5. Fotos de eventos
6. Por qué agendar con nosotros
7. Precios
8. Contacto (WhatsApp) y redes sociales
9. Footer

## 3. El único momento que le contaría a un amigo

La sincronización del contenido de la página al hacer scroll.

## 4. Qué hace esta web que ninguna otra hace

- La modernidad de la web, porque hace que nos veamos más profesionales.
- La actitud.
- La calidad de los vasitos preparados.

## 5. Un solo mundo o varias escenas

Poco de ambas, pero más varias escenas.

## 6. Material real

- Tengo todo, excepto textos.
- Los archivos van en `src/assets/` (la web los optimiza sola). La lista de nombres está en Pendientes.
- Los textos los redacta Claude.

## 7. Acción final y adónde lleva

- Número: 642 107 6638, el número tiene WhatsApp. Botón a WhatsApp con un mensaje ya escrito para cotizar o agendar.
- Solamente tenemos Instagram: [@snack.buenamordida](https://www.instagram.com/snack.buenamordida)

## 8. Desde dónde entra la gente

Principalmente dispositivos móviles, por eso la landing va mobile first, pero totalmente responsive por si entran en laptop o desktop.

---

## Colores de la web

Los dio el usuario (tema en OKLCH). El hex es una conversión aproximada, para tener una referencia rápida.

| Rol | OKLCH | Hex aprox. | Uso en la landing |
|---|---|---|---|
| Fondo (`--background`) | `oklch(0.9901 0.0161 95.2193)` | `#FFFCF0` | Fondo general, crema |
| Texto (`--foreground`) | `oklch(0.2138 0.0019 286.2347)` | `#19191A` | Texto, títulos, píldoras y botones oscuros |
| Primario (`--primary`) | `oklch(0.8480 0.1563 82.4419)` | `#FFC23D` | El color de acento: amarillo |
| Texto sobre primario (`--primary-foreground`) | `oklch(0.2002 0 0)` | `#161616` | Texto encima del amarillo |
| Secundario (`--secondary`) | `oklch(0.9565 0.0204 74.6609)` | `#F9EFE2` | Fondo alterno para cambiar de escena |
| Apagado (`--muted`) | `oklch(0.9665 0.0149 94.1982)` | `#F7F4E9` | Fondos suaves |
| Texto apagado (`--muted-foreground`) | `oklch(0.5555 0 0)` | `#737373` | Textos secundarios, etiquetas chicas |
| Gris claro (`--accent`) | `oklch(0.9702 0 0)` | `#F5F5F5` | Apoyo |
| Bordes (`--border`, `--input`) | `oklch(0.9219 0 0)` | `#E5E5E5` | Líneas y bordes |
| Anillo de foco (`--ring`) | igual que primario | `#FFC23D` | Foco de botones y links |
| Rojo (`--destructive`) | `oklch(0.5379 0.2186 25.9751)` | `#CF001C` | Solo errores |

**La landing solamente tema claro.** El modo oscuro que venía en el tema no se usa.

También venía en el tema:
- Fuentes: Albert Sans y DM Serif Display. **No se usan.** Se usa la misma tipografía de la referencia (ver abajo).
- Radio: `0.5rem`.
- Sombras suaves.
- Tracking: `-0.01em`.
- Colores de gráficas (`--chart-1` a `--chart-5`), unos azules que una landing no usa.

Notas de Claude (no del usuario):
- El amarillo sobre el crema casi no contrasta (≈1.5:1). Se ve en bloques grandes, como el footer, las píldoras, la línea que se dibuja o los resaltados, con texto oscuro encima. En textos o títulos sobre fondo crema no se lee, así que esos van en `#19191A`.
- La referencia es plana, sin sombras. Las sombras del tema se usarían poco o nada.

---

## Tipografía

"Usaremos la misma tipografía de referencia." Es la que usa two26.studio, medida en su código:

| Nivel | Fuente | En la referencia |
|---|---|---|
| Títulos | **MD Nichrome**, bold 700, mayúsculas | 128 px en desktop, interlineado 0.8 |
| Frases grandes y títulos de sección | **MD Nichrome Dark**, regular 400 | 80–100 px, interlineado ~0.85–1.05 |
| Texto normal, etiquetas, botones | **Neue Montreal**, 400 y 500 | 12–24 px |

Notas de Claude (no del usuario):
- Ninguna de las tres es gratuita para una web comercial. MD Nichrome es de Mass-Driver y Neue Montreal es de Pangram Pangram (gratis solo para uso personal). Hay que comprar las licencias web y poner los archivos (`.woff2`) en `public/fuentes/`. No se pueden tomar los archivos de la web de two26.
- Si las licencias se retrasan, se puede maquetar con fuentes parecidas y cambiarlas al final sin tocar el diseño.

---

## Referencia

https://two26.studio/. No se copian su paleta ni sus textos: Buena Mordida tiene su propia temática. Se toma la estructura y el movimiento: capas, frase fija que se colorea con el scroll, línea que se dibuja, fotos dentro de ventanas, footer de color pleno con el logo gigante. Debe ser lo más parecida a la web de referencia.

---

## Pendientes

- [x] Referencia de cómo debe ser la web: two26.studio.
- [x] El 642 107 6638 tiene WhatsApp.
- [x] Tipografía: la misma de la referencia.
- [x] Solo tema claro.
- [x] Orden de secciones: el del diseño aprobado (portada, cinta, por qué, galería, eventos, menú, opiniones, paquetes, preguntas, footer).
- [ ] Subir el material a `src/assets/` con estos nombres (jpg, png, webp o avif; el video en mp4):
  - `vasitos/vasito-portada-1` y `vasitos/vasito-portada-2` (PNG sin fondo, para la portada)
  - `vasitos/vasito-1` a `vasitos/vasito-4` y `vasitos/vasito-cerca`
  - `barra/barra-1`, `barra/barra-2`, `galeria/invitados`, `videos/montaje.mp4`
  - `eventos/boda`, `eventos/xv`, `eventos/cumpleanos`, `eventos/bautizo`, `eventos/graduacion`, `eventos/empresa`
  - `opiniones/cliente-1` a `opiniones/cliente-3`
- [ ] Textos que faltan, en `src/datos/`: menú (`menu.ts`), paquetes y precios (`paquetes.ts`), respuestas de preguntas (`preguntas.ts`) y reseñas reales (`opiniones.ts`).
- [ ] Licencias web de MD Nichrome y Neue Montreal, y sus archivos en `public/fuentes/`. Mientras tanto se usan Bricolage Grotesque (títulos) e Inter Tight (texto), que son gratis.
- [ ] Dominio y hosting. Recomendado: Vercel (gratis) con la dirección provisional buenamordida.vercel.app; al tener dominio se cambia `SITE_URL`.

---

## Cómo está hecha

Astro + TypeScript + Tailwind CSS v4 + GSAP (ScrollTrigger, SplitText) + Lenis. Página estática.

- `npm run dev`: verla mientras se edita. `npm run build`: genera `dist/` para publicar.
- `src/datos/`: textos y números (negocio, eventos, menú, paquetes, preguntas, opiniones).
- `src/componentes/secciones/`: una sección por archivo. `src/animaciones/`: un efecto por archivo.
