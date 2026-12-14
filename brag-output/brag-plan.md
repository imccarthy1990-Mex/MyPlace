# Brag plan — MyPlace Ops

**Qué es:** la app (celular primero) con la que el equipo de MyPlace hace limpieza, mantenimiento, lecturas de CFE e inventario, y que arma sola el desglose contable mensual por unidad.
**Para quién:** camaristas, Mtto y supervisores de MyPlace (piloto: Punta Marqués, Acapulco).
**Qué la distingue:** sustituye checklists en papel/WhatsApp; foto sólo con cámara en vivo con fecha/hora/GPS sellados; alerta de CFE contra el promedio de *esa* unidad; el reporte calcula el número que hoy se escribe a mano en la celda **D21** del Estado de Resultados.
**Claim más fuerte/gracioso:** "La celda D21 se llena sola."
**Hook visual:** chat de grupo que se desborda de mensajes de operación → "Esto no es un sistema."
**UI real a mostrar:** checklist de Turnover (OK / Falta / Dañado, timer, foto obligatoria, cámara con GPS ✓, "Checklist enviado"), Lecturas CFE con badge de alerta, Reporte contable mensual con columna "Gastos operación (D21)".
**Tono:** `app-store` (tarjetas limpias, slides suaves) con un remate seco.
**Caption:** "Menos WhatsApp. Más operación. MyPlace Ops ya está en piloto en Punta Marqués."

## Identidad visual
- Sistema de diseño real de la app: Tailwind v4 (versión del proyecto, 4.3.3) compilado con las clases copiadas de `ui.tsx`, `Shell.tsx`, `checklist`, `cfe`, `reportes`.
- Colores: slate-900 `#0f172a` (themeColor), slate-50, emerald-600, amber-500, red-600. Fuente: Inter (sans del sistema).
- Fondo del video: slate-950 con brillo suave esmeralda/azul. Teléfono 390 px de ancho para las pantallas móviles; ventana de navegador para el reporte.

## Datos
Todo es de ejemplo. Unidades = nombres placeholder del seed piloto (GH01 Bali, GH02/GH03 Bermuda). Huéspedes siempre "Huésped". Sin nombres de empleados. kWh, montos y minutos son ilustrativos (no son cifras reales).

## Música
120 BPM (beat 0.5 s, compás 2 s), La menor, progresión F–C–G–Am. Hook escaso (pad + pings de notificación en tonalidad), subida 2–3 s, entra el groove en 3.0 s. Todos los cortes caen en beat. SFX en tonalidad y bajo la música: pings, taps suaves, obturador, campanita de éxito, blip de alerta, whoosh en cortes.

## Storyboard (22.0 s, 30 fps = 660 frames)
| # | Tiempo | Escena | Texto en pantalla | Audio |
|---|---|---|---|---|
| 1 Hook | 0.0–3.0 | Burbujas de chat "Grupo Ops" apilándose cada 0.25 s ("¿Ya quedó la GH02?", "📷 IMG_2231.jpg", "¿Quién tomó la luz?", "Faltan 2 copas", "El A/C de Bali no enfría", "¿Y la factura?"…). En 1.5 s se oscurecen y entra el titular. | **Esto no es un sistema.** (1.5–3.0) | pings por burbuja, pad, riser |
| 2 Reveal | 3.0–6.0 | Las burbujas colapsan; entra el wordmark "MyPlace Ops" + 4 chips | Housekeeping · Mantenimiento · CFE · Inventario | drop |
| 3 Checklist | 6.0–11.5 | Teléfono: Turnover (salida), timer corriendo. Tap OK, tap Falta (2), cámara en vivo "GPS ✓" → foto con sello → "Enviar checklist" → ✅ Checklist enviado | **1 · Limpieza** / Checklist con foto obligatoria. / Cámara en vivo. Fecha, hora y GPS sellados. | taps, obturador, campanita |
| 4 CFE | 11.5–15.0 | Pantalla Lecturas CFE; tarjeta GH02 con badge rojo "+41% vs. promedio" | **2 · CFE** / La luz, por estancia. / Alerta si se pasa del promedio de esa unidad. | blip de alerta |
| 5 Reporte | 15.0–19.0 | Ventana "Reporte contable mensual"; montos cuentan hacia arriba; se resalta la columna D21; clic "Exportar CSV" | **3 · Reportes** / La celda D21 se llena sola. / CSV directo a Excel, listo para pegar. | tap, whoosh |
| 6 Outro | 19.0–22.0 | Wordmark + remate | **Menos WhatsApp. Más operación.** / Piloto: Punta Marqués, Acapulco | golpe final, cola |

Transiciones: lo viejo sale (0.25 s, sube y se desvanece) y luego entra lo nuevo (0.35 s); el teléfono se queda entre 3 y 4 y su pantalla se desliza.
