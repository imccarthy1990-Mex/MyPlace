# Instalación paso a paso — MyPlace Ops

Tiempo estimado: **45–60 min**. No necesitas instalar nada en tu computadora: todo se hace desde el navegador (Firebase, Vercel y GitHub).

> Los nombres de menús de Firebase/Vercel/Guesty cambian con frecuencia. Si algún botón no coincide exactamente, busca la opción equivalente. **[No verificado]** contra las pantallas actuales de cada servicio.

---

## Resumen de costos y riesgos (leer primero)

| Servicio | Plan | Costo esperado piloto | Nota |
|---|---|---|---|
| Firebase | **Blaze (pago por uso)** | ~$0–5 USD/mes | Para proyectos nuevos, Cloud Storage (fotos) requiere Blaze. Incluye cuota gratuita; configura una alerta de presupuesto. |
| Vercel | Hobby (gratis) o **Pro ($20 USD/mes)** | $0–20 USD/mes | **Riesgo:** los términos de Vercel limitan Hobby a uso no comercial; MyPlace es comercial → lo correcto es Pro. Hobby también limita el cron a 1 vez al día (suficiente para este diseño). |
| GitHub | Privado gratis | $0 | — |

**Estimación de fotos [Inferencia]:** ~8 fotos × ~300 KB × 30 limpiezas/día ≈ 2 GB/mes antes del borrado automático a 6 meses → ~12 GB en régimen estable ≈ $0.30 USD/mes de almacenamiento.

---

## Paso 1 — Crear el proyecto de Firebase

1. Entra a <https://console.firebase.google.com> con tu cuenta de Google (idealmente una cuenta de la empresa, no personal).
2. **Crear un proyecto** → nombre: `myplace-ops` → desactiva Google Analytics (no se usa) → Crear.
3. Abajo a la izquierda, **Actualizar plan → Blaze**. Vincula una tarjeta.
4. En Google Cloud Billing crea una **alerta de presupuesto** de $10 USD/mes (te avisa por correo si algo se dispara).

## Paso 2 — Activar el inicio de sesión

1. Menú **Compilación → Authentication → Comenzar**.
2. Pestaña **Método de acceso → Correo electrónico/contraseña → Habilitar** (sólo el primer interruptor) → Guardar.

> Los empleados entran con **username**; internamente se convierte en un correo técnico `username@usuarios.myplace-ops.local` que nunca recibe correo. No hay auto-registro.

## Paso 3 — Crear la base de datos (Firestore)

1. **Compilación → Firestore Database → Crear base de datos**.
2. Ubicación: `nam5 (United States)` **[Inferencia: menor latencia con Vercel, que corre en EE. UU.]**. *No se puede cambiar después.*
3. Modo: **producción**.
4. Pestaña **Reglas**: borra todo, pega el contenido del archivo [`firestore.rules`](firestore.rules) de este repo → **Publicar**.

## Paso 4 — Activar el almacenamiento de fotos (Storage)

1. **Compilación → Storage → Comenzar** → modo producción → misma ubicación.
2. Pestaña **Reglas**: pega el contenido de [`storage.rules`](storage.rules) → **Publicar**.

## Paso 5 — Obtener las llaves de Firebase

**5a. Llaves públicas (app web):**
1. Engrane ⚙️ → **Configuración del proyecto** → sección *Tus apps* → ícono **`</>`** (Web) → nombre `myplace-web` → Registrar (no actives Hosting).
2. Verás un bloque `firebaseConfig`. Anota: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `appId`.

**5b. Llave privada del servidor (SECRETA):**
1. ⚙️ → **Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada** → se descarga un archivo `.json`.
2. De ese archivo necesitas: `project_id`, `client_email` y `private_key`.
3. ⚠️ Este archivo da control total de la base de datos. **No lo mandes por WhatsApp/correo, no lo subas a GitHub, no lo pegues en un chat.** Guárdalo en tu gestor de contraseñas y borra la copia de Descargas cuando termines.

## Paso 6 — Publicar en Vercel

1. Entra a <https://vercel.com> con tu cuenta de GitHub → **Add New… → Project** → importa el repositorio **MyPlace**.
2. Framework: Next.js (se detecta solo). No cambies los comandos.
3. Abre **Environment Variables** y agrega (una por una, marcadas para *Production*, *Preview* y *Development*):

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` del paso 5a |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |
| `FIREBASE_PROJECT_ID` | `project_id` del JSON |
| `FIREBASE_CLIENT_EMAIL` | `client_email` del JSON |
| `FIREBASE_PRIVATE_KEY` | `private_key` del JSON, **completo**, desde `-----BEGIN PRIVATE KEY-----` hasta `-----END PRIVATE KEY-----\n` (pégalo tal cual, con los `\n`) |
| `CRON_SECRET` | Un texto largo aleatorio (ej. genera 32 caracteres en tu gestor de contraseñas) |
| `SETUP_TOKEN` | Otro texto aleatorio de 12+ caracteres (temporal, paso 7) |
| `GUESTY_CLIENT_ID` / `GUESTY_CLIENT_SECRET` / `GUESTY_WEBHOOK_TOKEN` | Déjalas para el paso 9 |

4. **Deploy**. En 2–3 minutos tendrás una URL tipo `https://myplace-xxxx.vercel.app`.
5. **Rama principal:** Vercel publica lo que esté en `main`. Este código se entregó en la rama `claude/myplace-housekeeping-platform-dmbbvn`; hay que **fusionarla a `main`** (Pull Request → Merge) para que cada push a `main` actualice el sitio.

## Paso 7 — Crear tu usuario Admin (una sola vez)

1. Abre `https://TU-URL.vercel.app/setup`.
2. Captura el `SETUP_TOKEN`, tu nombre, username (ej. `ian`) y contraseña. Deja marcado **"Cargar datos piloto de Punta Marqués"**.
3. Al terminar, en Vercel **borra la variable `SETUP_TOKEN`** y haz *Redeploy*. (Aunque no la borres, el asistente se desactiva solo al existir un Admin.)
4. Entra en `/login`.

## Paso 8 — Dejar listo el piloto

1. **Admin → Propiedades, unidades y NFC:** corrige nombres/capacidades de las unidades piloto (son *placeholders*: GH01 Bali, GH02 Bermuda, GH03 Bermuda) y agrega las que falten. Aquí también se agregan CDMX, Los Cabos y Huatulco cuando toque.
2. **Equipos:** captura para cada equipo la fecha del último servicio, garantía, marca/modelo. Sin fecha, el equipo aparece como "Sin fecha" y no genera preventivos.
3. **Inventario:** ajusta los costos de reposición (vienen estimados) y los par levels.
4. **Admin → Plantillas:** revisa las 4 plantillas (turnover, stay-over, profunda, rondín). Cada cambio crea una versión nueva.
5. **Admin → Usuarios:** da de alta camaristas, Mtto y supervisor. La contraseña temporal se muestra **una sola vez**; entrégala en persona. Captura la **tarifa/hora** si quieres costear mano de obra.
6. **NFC:** compra tags NTAG213 (adhesivos). En *Admin → Unidades* toca "Copiar liga NFC" y grábala con la app gratuita **NFC Tools** (Escribir → Agregar registro → URL). Pega el tag en un lugar discreto de la unidad.
7. **Celulares del equipo:** abrir la URL en Chrome (Android) o Safari (iPhone) → "Agregar a pantalla de inicio". La primera vez pedirá permiso de **cámara** y **ubicación**: hay que aceptar ambos.

## Paso 9 — Conectar Guesty

1. ⚠️ **Regenera el Client Secret** en Guesty (*Integraciones → Herramientas para desarrolladores → Aplicaciones OAuth*) antes de usarlo: el actual debe tratarse como expuesto.
2. En Vercel agrega `GUESTY_CLIENT_ID`, `GUESTY_CLIENT_SECRET` y `GUESTY_WEBHOOK_TOKEN` (texto aleatorio) → Redeploy. **Nunca** los pegues en un chat, issue o comentario.
3. En la app: **Admin → Guesty → Sincronizar listings**. Las unidades cuyo nombre coincida con el *nickname* de Guesty se ligan solas; el resto aparece en "Listings sin mapear" para ligarlas con un clic.
4. **Webhook de reservaciones:** registrar en Guesty un webhook para `reservation.new` y `reservation.updated` apuntando a
   `https://TU-URL.vercel.app/api/guesty/webhook?token=TU_GUESTY_WEBHOOK_TOKEN`.
   **[No verificado]** si tu plan de Guesty lo permite desde la pantalla o sólo vía API (`POST /v1/webhooks`). Si es sólo vía API, se puede agregar un botón en *Admin → Guesty* que lo registre automáticamente.
5. Si un secreto se expone (captura de pantalla, commit por error, etc.): **regenéralo en Guesty de inmediato** y actualiza la variable en Vercel.

## Paso 10 — Verificar el cron diario

Vercel → proyecto → **Settings → Cron Jobs**: debe aparecer `/api/cron/diario` (12:00 UTC = 6:00 am CDMX). Ese proceso genera tickets preventivos, marca tickets escalados y borra fotos vencidas. Puedes correrlo a mano con el botón *Run*.

---

### Solución de problemas

| Síntoma | Causa probable |
|---|---|
| "Faltan FIREBASE_PROJECT_ID…" | Variables del servidor mal capturadas en Vercel o falta Redeploy. |
| "Sesión expirada" en todo | `NEXT_PUBLIC_FIREBASE_*` de un proyecto y `FIREBASE_*` de otro. |
| No abre la cámara | Permiso de cámara denegado en el navegador, o el sitio no está en `https`. |
| La foto no sube | Storage no activado (paso 4) o reglas sin publicar. |
| "No hay plantilla de X para esta unidad" | Falta plantilla de ese tipo para la propiedad (Admin → Plantillas). |
