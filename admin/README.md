# Panel administrativo de Buena Mordida

App Astro 7 aparte de la landing, desplegada como **segundo proyecto de Vercel** en
`admin.buenamordida.com`, detrás de **Cloudflare Access**. Fase 1: acceso seguro, cuentas,
sesiones, bitácora y guía de estilo. Las fases siguientes agregan contenido, medios y Cloudflare.

```
 Tú ──► Cloudflare (proxy + Access + WAF) ──► Vercel: admin.buenamordida.com ──► Neon (Postgres)
          solo correos permitidos               Astro en servidor, CSP estricta
                                                verifica el token de Access en cada petición

 Visitante ──► www.buenamordida.com (Vercel, otro proyecto, estático; no ve nada del panel)
```

## Seguridad que ya trae

- **Sin registro.** Las cuentas solo se crean por CLI (`npm run admin:create`) y además el usuario
  debe estar en `ADMIN_USUARIOS` (se revisa en cada petición: quitarlo corta el acceso al instante).
- **Contraseñas:** Argon2id (19 MiB, 2 iteraciones), mínimo 12 caracteres, rechazo de contraseñas
  filtradas (Have I Been Pwned por k-anonymity: solo viajan 5 caracteres del hash).
- **2FA obligatorio (TOTP)** con 10 códigos de recuperación de un solo uso; un código TOTP no se
  puede reutilizar. Los secretos TOTP se guardan cifrados (AES-256-GCM).
- **Login:** Turnstile verificado en el servidor, mensaje genérico, tiempo de respuesta constante,
  límite de 5 fallos/15 min por cuenta y 20 por IP, con bloqueo progresivo (1 h tras 10 fallos en
  24 h, 24 h tras 20).
- **Sesiones en el servidor:** cookie `__Host-` HttpOnly, Secure, SameSite=Strict; la base guarda
  solo el HMAC del token; 30 min de inactividad y 12 h absolutas; el ID cambia al completar el 2FA;
  pantalla de sesiones activas para cerrarlas a distancia.
- **CSRF** con token sincronizado en cada mutación (doble envío en el login) + comprobación de origen.
- **Roles** `owner` / `editor` verificados en el servidor en cada página y endpoint.
- **Cabeceras:** CSP con hashes (sin `unsafe-inline` ni `unsafe-eval`), HSTS, `nosniff`,
  `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy, COOP/CORP, `X-Robots-Tag: noindex`.
- **Bitácora inmutable:** un trigger de Postgres impide `UPDATE`, `DELETE` y `TRUNCATE`.
- **Entrada con usuario, no con correo.** No se envía ningún email; la recuperación la hace el dueño por CLI.
  El correo solo lo usa Cloudflare Access, antes de llegar al panel.

## Desarrollo local

Requisitos: Docker y Node ≥ 22.12 (la app trae su propio Node 24 en `node_modules`, porque
Astro 7.5 pide ≥ 22.23.4; `npm run …` lo usa solo).

```bash
cd admin
npm install
cp .env.example .env          # llena SESSION_SECRET y ADMIN_USUARIOS; Turnstile con las llaves de prueba
npm run db:levantar           # Postgres local en 127.0.0.1:15433
npm run db:migrar
npm run admin:create -- --usuario tu-usuario --rol owner
npm run dev                   # http://localhost:4330/admin  (la CSP solo se aplica en el build)
```

Para probar como en producción: `npm run build` y luego
`PORT=4331 node_modules/node/bin/node.exe --env-file=.env dist/server/entry.mjs`.
Abre **http://localhost:4331** (no `127.0.0.1`: la comprobación de origen usa `localhost`).

### Pruebas

```bash
npm test                                         # 23 pruebas de autenticación, autorización y CSRF
npx tsx pruebas/pantallas.ts <ruta/axe.min.js>   # recorrido en Chrome a 5 tamaños + axe
```

Ambas necesitan el panel construido corriendo en el puerto 4331 y la base local. Borran y recrean
solo las cuentas `*@prueba.local`.

## Cuentas (CLI)

| Comando | Para qué |
|---|---|
| `npm run admin:create -- --usuario X --rol owner\|editor` | Crea la cuenta: contraseña, QR del 2FA y 10 códigos de recuperación |
| `npm run admin:listar` | Lista cuentas, rol, estado y último acceso |
| `npm run admin:reset-contrasena -- --usuario X` | Contraseña nueva y cierra todas sus sesiones |
| `npm run admin:reset-2fa -- --usuario X` | Nuevo 2FA y nuevos códigos (si perdió el teléfono) |
| `npm run admin:desactivar -- --usuario X` / `admin:activar` | Bloquea o reactiva la cuenta |

Para producción, pon en `.env` la `DATABASE_URL` de Neon y **el mismo `SESSION_SECRET` que tiene
Vercel**: con otro secreto el 2FA no se puede descifrar.

## Despliegue paso a paso

### 1. Base de datos (Neon)
1. En Vercel → Storage → *Create* → **Neon** (plan gratis). Conéctala al proyecto del panel.
2. Copia la cadena **pooled** (`…-pooler…`, con `sslmode=require`).
3. En tu computadora: `DATABASE_URL="<cadena>" npm run db:migrar`.
4. Crea tu cuenta: `DATABASE_URL="<cadena>" SESSION_SECRET="<el de Vercel>" npm run admin:create -- --usuario tu-usuario --rol owner`.

### 2. Proyecto en Vercel
1. *Add New Project* → el mismo repositorio → **Root Directory: `admin`** → Framework: Astro.
2. Node.js 24 en *Settings → Build and Deployment*.
3. Variables de entorno (Production): `DATABASE_URL`, `ADMIN_USUARIOS`, `ACCESS_EMAILS`, `SESSION_SECRET`,
   `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`.
4. *Domains* → agrega `admin.buenamordida.com`.
5. Mientras falten `CF_ACCESS_*`, el panel responde 503 a propósito: en Vercel no funciona sin Access.

### 3. DNS y SSL en Cloudflare
1. DNS → registro `CNAME admin → cname.vercel-dns.com`. Déjalo en **nube gris** hasta que Vercel
   muestre el certificado como válido; después cámbialo a **nube naranja** (proxy).
2. SSL/TLS → modo **Full (strict)**. *Edge Certificates*: **Always Use HTTPS** activo,
   **Minimum TLS 1.2**, **HSTS** activo.
3. `www` sigue en nube gris, directo a Vercel, como hoy.

### 4. Cloudflare Access (Zero Trust, gratis hasta 50 usuarios)
1. Zero Trust → *Access → Applications → Add → Self-hosted*.
2. Dominio: `admin.buenamordida.com`, ruta vacía (todo el subdominio). Sesión: 24 h.
3. Política **Allow** → *Include → Emails* → los mismos correos de `ACCESS_EMAILS`.
   Método de inicio: *One-time PIN* (te llega un código al correo; lo envía Cloudflare, no el panel).
4. En la app creada copia el **Application Audience (AUD) Tag** → `CF_ACCESS_AUD`, y tu
   *team domain* (`<equipo>.cloudflareaccess.com`) → `CF_ACCESS_TEAM_DOMAIN`.
5. Para que Vercel pueda renovar el certificado: crea **otra** aplicación self-hosted con la ruta
   `admin.buenamordida.com/.well-known/acme-challenge` y una política **Bypass → Everyone**.

### 5. Turnstile
Cloudflare → Turnstile → *Add widget*: hostname `admin.buenamordida.com`, modo **Managed**
(no bloquea a usuarios de lector de pantalla). Copia las llaves a `TURNSTILE_SITE_KEY` y
`TURNSTILE_SECRET_KEY`.

### 6. Reglas WAF (plan gratis)
- *Security → WAF → Rate limiting rules*: si
  `http.host eq "admin.buenamordida.com" and http.request.uri.path eq "/admin/login" and http.request.method eq "POST"`
  supera 5 peticiones en 10 s por IP → **Block** 10 s.
- *Security → WAF → Custom rules*: si `http.host eq "admin.buenamordida.com" and cf.threat_score gt 10`
  → **Managed Challenge**.
- *Security → Bots*: **Bot Fight Mode** activo. *Managed Rules*: activas.

### 7. Token de API de Cloudflare (se usa en la fase 4)
*My Profile → API Tokens → Create Custom Token*, solo para la zona `buenamordida.com`:
Zone:Read, Analytics:Read, DNS:Read, SSL and Certificates:Read, Firewall Services:Read y Cache
Purge (solo si se usa el purgado). **Nunca** la Global API Key.

## Prueba manual con lector de pantalla (pendiente de hacer por una persona)

Con NVDA + Firefox/Chrome en Windows, o VoiceOver + Safari en iPhone:
1. **Login:** Tab → se anuncia "Saltar al contenido"; cada campo anuncia su etiqueta; el gestor de
   contraseñas ofrece llenar usuario y contraseña; con datos malos el error se lee solo al recargar.
2. **Turnstile:** se puede completar con teclado (modo gestionado casi nunca pide interacción).
3. **2FA:** el grupo "¿Con qué quieres verificar?" se anuncia como botones de opción; el teclado
   numérico aparece en el celular; el SMS/app ofrece el código (`one-time-code`).
4. **Mi cuenta:** la tabla de sesiones se recorre con las teclas de tabla y cada botón "Cerrar" dice
   qué sesión cierra; el diálogo de confirmación atrapa el foco y Esc lo cierra.
5. **Avisos:** al cambiar la contraseña se anuncia "¡Listo! Tu contraseña cambió…".
