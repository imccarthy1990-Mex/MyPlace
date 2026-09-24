# MyPlace Ops — Housekeeping, Mantenimiento, CFE e Inventario

App web (celular primero) para el equipo de MyPlace. Sustituye los checklists en papel/WhatsApp, guarda evidencia fotográfica, controla el consumo de CFE por estancia, gestiona mantenimiento preventivo y reactivo, controla inventario (vajilla/blancos/consumibles) y genera el desglose contable mensual por unidad.

- **Piloto:** MyPlace Acapulco / Punta Marqués (datos semilla).
- **Multi-propiedad desde el día uno:** CDMX, Los Cabos y Huatulco se agregan desde el panel sin cambiar el esquema.
- **Stack:** Next.js 16 (App Router) · Firebase (Auth, Firestore, Storage) · Vercel · GitHub.

👉 **Instalación paso a paso (sin conocimientos de desarrollo): [SETUP.md](SETUP.md)**

---

## Roles

| Rol | Qué ve / hace |
|---|---|
| **Camarista** | Sólo sus unidades asignadas. Llena checklists (turnover, stay-over, profunda, rondín), captura lecturas CFE, reporta fallas. No ve dashboard. |
| **Mtto** | Sólo tickets asignados a él (reactivos + preventivos, incluye alberca/jacuzzi privado). Abierto → en proceso → resuelto, con foto de resolución obligatoria. Rondines de batería de chapas/controles. Registra servicios. |
| **Supervisor** | Todas las unidades de sus propiedades. Aprueba/rechaza checklists, reasigna/resuelve tickets, dashboard y reportes (lectura). |
| **Admin** | Todo lo anterior + usuarios, plantillas, catálogo de equipos e inventario, parámetros, exportación contable, Guesty. |

No hay auto-registro. El Admin da de alta cada usuario (username + contraseña temporal); al primer ingreso el sistema obliga a cambiar la contraseña. Desactivar a un usuario corta su acceso de inmediato.

## Cómo funciona cada módulo

**Checklists** — La plantilla se elige sola según unidad + tipo (prioridad: unidad > propiedad > global; versión vigente más alta). Las plantillas nunca se sobreescriben: cada edición crea una versión nueva y cada sesión guarda copia de los items con los que se hizo. Cantidades esperadas: fijas en la plantilla o calculadas con el *par level* por capacidad de la unidad. Máximo 8 checkpoints fotográficos por plantilla. El timer lo fija el servidor al abrir y al enviar (no editable). No se puede enviar si falta una foto obligatoria. "Faltante/dañado" registra cantidad y genera automáticamente el movimiento de inventario y, si el item es un equipo o instalación, el ticket de Mtto (autoasignado al Mtto de la propiedad).

**Fotos** — Sólo cámara en vivo (no existe botón de galería). Cada foto lleva sellados fecha/hora, coordenadas GPS y etiqueta, y además se guardan como metadata. Retención: checklist/CFE 6 meses; fotos de servicio = garantía del equipo + 1 mes (mínimo 6 meses). El borrado lo hace el cron diario.

**CFE** — Lectura manual + foto del medidor en check-in y checkout (sin OCR). kWh total y kWh/día se calculan con los timestamps reales de las lecturas. Alerta si la estancia supera en X % (default 35 %) el promedio histórico *de esa unidad*; no alerta hasta tener 3 estancias de línea base. El cálculo es agnóstico al medio: agua usará la misma función cuando haya medidor.

**Mantenimiento preventivo** — Catálogo de equipos por unidad con `atendido_por` (camarista = baterías de chapa/control en rondín; Mtto = servicio real). Intervalos por tipo (A/C 180 días, filtro 365, alberca/jacuzzi 7…) editables por equipo. Próximo servicio = último + intervalo. Vistas "vencidos" y "próximos 30 días". El cron diario abre un ticket `preventivo_calendario` por cada equipo Mtto vencido (sin duplicar). Un rondín con la chapa/control en OK actualiza la fecha de ese equipo. Cada servicio exige foto del trabajo + foto de factura/nota y "cubierto por garantía".

**Mantenimiento reactivo** — Nace del checklist o de "Reportar falla". Si un ticket pasa más de N horas (default 24) sin cambiar de status se marca **escalado** y aparece como alerta en el dashboard del supervisor. Resolver con costo > 0 exige factura y queda en `historial_servicio` (única fuente de costos de Mtto del reporte).

**Inventario** — Catálogo con costo de reposición y par level por capacidad. Consumibles: cantidad repuesta en cada turnover. Vajilla/blancos: bajas por rotura/faltante con costo por unidad y, cuando hay estancia, por huésped. Foto del "set completo de vajilla" en cada turnover. Alerta de consumo anómalo de consumibles con la misma lógica que CFE.

**NFC** — Cada unidad tiene una liga `/checklist?unidad={id}&modo=rondin` (Admin → Unidades → "Copiar liga NFC") para grabarla en un tag NTAG213. Regla de refresh: unidad vacía más de N días (default 7) con llegada en < 24 h → "requiere refresh" en el dashboard.

**Guesty (Fase 1)** — Sincroniza listings → unidades (liga por `guesty_listing_id`, empata por nombre o mapeo manual; nunca crea unidades a ciegas). Webhook de reservaciones → estancias (entrada/salida, huésped). Credenciales sólo en variables de entorno del servidor.

**Reporte contable** — Por unidad y mes: mano de obra (minutos × tarifa/hora del empleado), consumibles, vajilla/blancos, Mtto reactivo, Mtto preventivo y **`gastos_operacion_total`** = el número que hoy se escribe a mano en la celda **D21** de cada tab mensual del Estado de Resultados. Export CSV (abre directo en Excel) listo para pegar.

**Dashboard** — Semáforo por unidad (limpieza, ocupación, tickets, CFE, consumibles, preventivo), minutos promedio por camarista, costo de rotura del mes por propiedad, ranking de incidencias, preventivo vencido/próximo y alertas.

## Arquitectura y seguridad

- **Todo el acceso a datos pasa por las API routes** (`src/app/api/**`) con `firebase-admin`, que validan token, rol y alcance por propiedad. Las reglas de Firestore **niegan todo** acceso directo desde el navegador.
- Storage: cada usuario sólo puede subir imágenes (≤ 8 MB) a `fotos/{su uid}/…`; nadie borra ni sobreescribe desde el cliente. El servidor rechaza fotos de carpetas ajenas.
- **Ningún secreto en el repo.** `.env*` está en `.gitignore` desde el primer commit. Ver `.env.example`.
- El cron (`/api/cron/diario`, 1 vez al día) está protegido con `CRON_SECRET`; el webhook de Guesty con `GUESTY_WEBHOOK_TOKEN`; el asistente `/setup` con `SETUP_TOKEN` y se autodesactiva al existir un Admin.

```
src/lib/types.ts          Modelo de datos (colecciones Firestore)
src/lib/domain/*          Reglas de negocio puras y probadas (CFE, preventivo, par level, checklist, reporte, semáforo, retención, Guesty)
src/lib/server/*          Auth/alcance, acceso a Firestore, servicios (cierre de checklist, tickets, cron), dashboard, reportes, cliente Guesty
src/app/api/**            Endpoints
src/app/**/page.tsx       Pantallas por rol
src/components/*          Cámara en vivo, Shell/navegación, UI
src/lib/seed/piloto.ts    Datos piloto Punta Marqués
firestore.rules / storage.rules
```

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # llenar valores
npm run dev                  # http://localhost:3000
npm test                     # pruebas de reglas de negocio
npm run typecheck && npm run lint
npm run seed                 # datos piloto
npm run crear-admin -- --username ian --nombre "Ian McCarthy" --password "********"
```

Con emuladores de Firebase: define `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`, `FIREBASE_STORAGE_EMULATOR_HOST` y `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=1` (el servidor no pide credenciales en ese modo).

## Preguntas abiertas (se construyó con valores por defecto configurables)

| Pregunta | Qué hace hoy la app | Dónde se cambia |
|---|---|---|
| ¿Se captura tarifa/hora por camarista? | Campo `tarifa_hora_mxn` por usuario, **default $0** → la línea de mano de obra sale en $0 hasta que se capture. | Admin → Usuarios |
| ¿Plan exacto de Guesty (webhooks, escritura)? | Fase 1 construida (lectura de listings + webhook). **Fase 1.5 (bloquear unidad en Guesty por ticket crítico) NO construida** hasta confirmar permisos de escritura. | — |
| ¿Umbral % de anomalía CFE / consumibles? | **35 % / 35 %**, con mínimo 3 estancias de línea base. | Admin → Parámetros |
| ¿Horas sin movimiento para escalar? | **24 h**. | Admin → Parámetros |

## Fuera del MVP (Fase 2)

- Lista diaria automática de checklists según checkouts reales de Guesty.
- Módulo de seguridad/cumplimiento (extintores, detectores de humo, checklist semestral).
- Ingresos por reservación desde Guesty (hoy captura manual en el reporte).
- Notificaciones push/email del escalamiento (hoy: alerta en dashboard).
