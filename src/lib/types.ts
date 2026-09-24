// Modelo de datos Firestore — MyPlace Ops.
// Todas las fechas se guardan como ISO string (UTC) para que el mismo tipo
// sirva en servidor, cliente y exportaciones CSV sin conversiones.
// Cada documento operativo lleva `propiedadId` denormalizado para poder
// filtrar por alcance (supervisor) sin joins.

export type Rol = "camarista" | "mtto" | "supervisor" | "admin";
export const ROLES: Rol[] = ["camarista", "mtto", "supervisor", "admin"];

export type Ciudad = "Acapulco" | "CDMX" | "Cabos" | "Huatulco";
export const CIUDADES: Ciudad[] = ["Acapulco", "CDMX", "Cabos", "Huatulco"];

export interface Propiedad {
  id: string;
  nombre: string;
  ciudad: Ciudad;
}

export interface Unidad {
  id: string;
  propiedadId: string;
  nombre: string;
  torre?: string;
  capacidad_huespedes: number;
  guesty_listing_id?: string;
  tiene_alberca_privada: boolean;
  tiene_jacuzzi_privado: boolean;
  descripcion?: string;
  activo?: boolean;
}

export type TipoLimpieza = "turnover" | "stay_over" | "deep_clean" | "rondin";
export const TIPOS_LIMPIEZA: TipoLimpieza[] = ["turnover", "stay_over", "deep_clean", "rondin"];

export type CategoriaInventario = "vajilla" | "blancos" | "consumible";

export type TipoEquipo =
  | "ac"
  | "lavadora"
  | "refrigerador"
  | "filtro_agua"
  | "alberca_privada"
  | "jacuzzi_privado"
  | "chapa_bateria"
  | "control_bateria"
  | "otro";
export const TIPOS_EQUIPO: TipoEquipo[] = [
  "ac",
  "lavadora",
  "refrigerador",
  "filtro_agua",
  "alberca_privada",
  "jacuzzi_privado",
  "chapa_bateria",
  "control_bateria",
  "otro",
];

export interface ItemChecklist {
  id: string;
  categoria: string;
  descripcion: string;
  /** Si se omite y hay inventarioItemId, se calcula con el par level por capacidad. */
  cantidad_esperada?: number;
  requiere_foto: boolean;
  /** Liga el item al catálogo de inventario (vajilla/blancos/consumibles). */
  inventarioItemId?: string;
  /** Si el item corresponde a un equipo de la unidad (A/C, chapa, alberca…). */
  equipoTipo?: TipoEquipo;
  /** Si al marcarse dañado debe abrir ticket de Mtto (instalaciones sin equipo catalogado). */
  genera_ticket?: boolean;
}

export interface PlantillaChecklist {
  id: string;
  /** Alcance: si hay unidadId aplica a esa unidad; si no, propiedadId; si ninguno, global. */
  unidadId?: string | null;
  propiedadId?: string | null;
  nombre: string;
  tipo: TipoLimpieza;
  version: number;
  items: ItemChecklist[];
  checkpoints_fotograficos: string[];
  vigente_desde: string;
  creado_por?: string;
}

export type EstadoItem = "ok" | "faltante" | "dañado";

export interface GeoPos {
  lat: number;
  lng: number;
  precision_m?: number;
}

export interface Respuesta {
  itemId: string;
  estado: EstadoItem;
  cantidad_reportada?: number;
  fotoUrl?: string;
  fotoPath?: string;
  geo?: GeoPos | null;
  timestamp: string;
  nota?: string;
}

export type StatusSesion = "en_progreso" | "completado" | "aprobado" | "rechazado";

export interface SesionLimpieza {
  id: string;
  unidadId: string;
  propiedadId: string;
  plantillaId: string;
  plantilla_version: number;
  /** Copia congelada de los items al iniciar (la plantilla puede cambiar después). */
  items: ItemChecklist[];
  checkpoints_fotograficos: string[];
  tipo: TipoLimpieza;
  camaristaId: string;
  camarista_nombre: string;
  fecha_inicio: string;
  fecha_fin?: string;
  duracion_min?: number;
  tarifa_hora_mxn?: number;
  costo_mano_obra?: number;
  respuestas: Respuesta[];
  status: StatusSesion;
  selfie_cierre_url?: string;
  estanciaId?: string | null;
  revisado_por?: string;
  comentario_revision?: string;
}

export interface LecturaMedidor {
  valor_kwh: number;
  fotoUrl: string;
  fotoPath?: string;
  timestamp: string;
  capturado_por?: string;
}

export interface EstanciaHuesped {
  id: string;
  unidadId: string;
  propiedadId: string;
  guesty_reservation_id?: string;
  huesped_nombre?: string;
  huespedes?: number;
  status?: "confirmada" | "cancelada" | "en_curso" | "terminada";
  checkin_programado?: string;
  checkout_programado?: string;
  checkin_real?: string;
  checkout_real?: string;
  lectura_cfe_checkin?: LecturaMedidor;
  lectura_cfe_checkout?: LecturaMedidor;
  kwh_total_estancia?: number;
  kwh_promedio_dia?: number;
  linea_base_kwh_dia?: number | null;
  desviacion_pct?: number | null;
  alerta_anomalia?: boolean;
  // Patrón preparado para agua (no construido): lectura_agua_checkin / lectura_agua_checkout
}

export type AtendidoPor = "camarista" | "mtto";

export interface Equipo {
  id: string;
  unidadId: string;
  propiedadId: string;
  tipo: TipoEquipo;
  nombre?: string;
  atendido_por: AtendidoPor;
  marca_modelo?: string;
  fecha_instalacion?: string;
  proveedor?: string;
  garantia_vence?: string | null;
  intervalo_servicio_dias: number;
  fecha_ultimo_servicio?: string | null;
  fecha_proximo_servicio?: string | null;
  activo?: boolean;
}

export type TipoServicio = "preventivo" | "reactivo";

export interface HistorialServicio {
  id: string;
  equipoId?: string | null;
  unidadId: string;
  propiedadId: string;
  fecha: string;
  tecnico_o_proveedor: string;
  costo: number;
  fotoTrabajo_url: string;
  fotoFactura_url?: string;
  notas?: string;
  cubierto_por_garantia: boolean;
  tipo: TipoServicio;
  ticketMttoId?: string | null;
  registrado_por: string;
}

export type OrigenTicket = "checklist" | "preventivo_calendario" | "reporte_manual";
export type StatusTicket = "abierto" | "en_proceso" | "resuelto";
export type Prioridad = "baja" | "media" | "alta" | "critica";

export interface TicketMantenimiento {
  id: string;
  unidadId: string;
  propiedadId: string;
  equipoId?: string | null;
  origen: OrigenTicket;
  descripcion: string;
  fotoEvidencia_url?: string;
  prioridad: Prioridad;
  status: StatusTicket;
  asignadoA?: string | null;
  creado_por: string;
  fecha_apertura: string;
  fecha_ultimo_movimiento: string;
  fecha_resolucion?: string;
  fotoResolucion_url?: string;
  notas_resolucion?: string;
  escalado: boolean;
  sesionId?: string;
}

export interface InventarioItem {
  id: string;
  categoria: CategoriaInventario;
  nombre: string;
  costo_unitario_reposicion: number;
  /** capacidad_huespedes -> cantidad esperada. Ej. { "2": 4, "4": 6, "6": 8 } */
  par_level_por_capacidad: Record<string, number>;
}

export type TipoMovimiento = "reposicion_completa" | "faltante" | "roto";

export interface InventarioMovimiento {
  id: string;
  unidadId: string;
  propiedadId: string;
  itemId: string;
  item_nombre: string;
  categoria: CategoriaInventario;
  sesionId?: string;
  tipo: TipoMovimiento;
  cantidad: number;
  costo_total: number;
  fecha: string;
  estanciaId?: string | null;
}

export interface Usuario {
  id: string;
  nombre: string;
  username: string;
  rol: Rol;
  propiedadesAsignadas: string[];
  /** Vacío = todas las unidades de sus propiedades. */
  unidadesAsignadas?: string[];
  activo: boolean;
  tarifa_hora_mxn?: number;
  debe_cambiar_password?: boolean;
}

export interface ReporteMensual {
  id: string;
  unidadId: string;
  propiedadId: string;
  unidad_nombre: string;
  mes: number;
  anio: number;
  ingresos_reservaciones: number;
  gastos_limpieza_mano_obra: number;
  gastos_consumibles: number;
  gastos_vajilla_blancos_roto: number;
  gastos_mtto_reactivo: number;
  gastos_mtto_preventivo: number;
  gastos_operacion_total: number;
  exportado_en?: string;
}

export type TipoFoto = "checklist" | "cfe" | "servicio" | "ticket";

export interface FotoRegistro {
  id: string;
  path: string;
  tipo: TipoFoto;
  subida_por: string;
  fecha: string;
  expira_en: string;
  borrada?: boolean;
}

export interface Configuracion {
  umbral_cfe_pct: number;
  umbral_consumibles_pct: number;
  horas_escalado: number;
  dias_refresh: number;
  horas_refresh: number;
  retencion_meses_fotos: number;
  min_estancias_linea_base: number;
  horas_limpieza_verde: number;
}

// Valores por defecto — pendientes de confirmación con Ian (ver README, "Preguntas abiertas").
export const CONFIG_DEFAULT: Configuracion = {
  umbral_cfe_pct: 35,
  umbral_consumibles_pct: 35,
  horas_escalado: 24,
  dias_refresh: 7,
  horas_refresh: 24,
  retencion_meses_fotos: 6,
  min_estancias_linea_base: 3,
  horas_limpieza_verde: 72,
};

export interface Notificacion {
  id: string;
  propiedadId: string;
  tipo: "ticket_escalado" | "cfe_anomalia" | "consumibles_anomalia";
  mensaje: string;
  refId: string;
  fecha: string;
  leida: boolean;
}
