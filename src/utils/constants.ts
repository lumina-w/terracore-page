// Single source of truth for the landing's section data.
// Each array below is consumed by exactly one section component:
//   PLANS       -> Pricing.astro       (pricing cards)
//   IMPACT_ROWS -> Impacto.astro       (before / after table)
//   BENEFITS    -> Benefits.astro      (why-TerraCore grid)
//   FAQ         -> FAQSection.astro (copy) + index.astro (FAQPage JSON-LD)

import type { OperationSize } from '../../api/lead';

// Single source of truth for the contact WhatsApp number, read at build time.
export const WHATSAPP_NUMBER = import.meta.env.CONTACT_WHATSAPP || '573108283088';
export const waLink = (text?: string) =>
  text
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${WHATSAPP_NUMBER}`;
// Human-readable "+57 XXX XXX XXXX" form for Colombian mobile numbers; falls
// back to a plain "+<number>" if the value doesn't match that shape.
const coMobileMatch = /^57(\d{3})(\d{3})(\d{4})$/.exec(WHATSAPP_NUMBER);
export const WHATSAPP_DISPLAY = coMobileMatch
  ? `+57 ${coMobileMatch[1]} ${coMobileMatch[2]} ${coMobileMatch[3]}`
  : `+${WHATSAPP_NUMBER}`;

export interface Plan {
  /** Plan name shown as the card eyebrow (e.g. "Semilla"). */
  name: string;
  /** One-line positioning sentence under the name. */
  desc: string;
  /** Price headline (e.g. "COP $2.500.000" or a label like "A consultar"). */
  priceMain: string;
  /** Price suffix rendered next to the headline (e.g. "/mes"). */
  priceSub: string;
  /** When true, priceMain renders as a plain label instead of an amount. */
  priceIsLabel: boolean;
  /** Small print under the price, or null when there is none. */
  priceNote: string | null;
  /** Optional value-framing line (only used by the entry plan today). */
  valueNote?: string;
  /** Bullet list of what the plan includes. */
  features: string[];
  /** CTA button label. */
  cta: string;
  /** CTA destination. All plans route to the #demo lead form. */
  ctaHref: string;
  /** Highlights the card as "Recomendado". Exactly one plan should set this. */
  featured: boolean;
  /** Code of the `operation_size` radio in ContactForm.astro (OPERATION_SIZES
   *  in api/lead.ts); preselected when this plan's CTA is clicked. */
  operationSize: OperationSize;
}

export const PLANS: Plan[] = [
  {
    name: 'Semilla',
    desc: 'Para validar TerraCore en tu finca y dejar de operar a ciegas.',
    priceMain: 'COP $2.500.000',
    priceSub: '/mes',
    priceIsLabel: false,
    priceNote: 'Prueba de 14 días sin tarjeta',
    valueNote: 'Menos de lo que cuesta una compra de urgencia evitable al mes.',
    features: [
      'Deja de operar de memoria y con cuadernos',
      'Alertas antes de perder un animal o un insumo',
      '1 sede · 5 usuarios máximo',
      'Roles Admin y Operario únicamente',
      'Animales (CRUD completo + estado de salud)',
      'Cultivos (variedad, hectáreas, siembra y estado)',
      'Ganadera, agrícola o mixta: ves solo los módulos de tu operación',
      'Salud Animal (vacunas + alertas próximas 30 días)',
      'Producción (lotes con insumos usados y horas trabajadas)',
      'Insumos (inventario + alertas de stock)',
      'Finanzas (P&L del mes, histórico y patrimonio estimado, solo lectura)',
      'Dashboard (KPI, comparativo mensual y producción de los últimos 6 meses)',
      'Implementación en 24 horas',
    ],
    cta: 'Quiero el plan Semilla',
    ctaHref: '/#demo',
    featured: false,
    operationSize: 'small',
  },
  {
    name: 'Profesional',
    desc: 'Para operaciones mixtas complejas que necesitan saber qué genera y qué cuesta cada área.',
    priceMain: 'COP $5.000.000',
    priceSub: '/mes',
    priceIsLabel: false,
    priceNote: null,
    features: [
      'Sabe exactamente qué área de tu finca es rentable',
      'Todo lo de Semilla +',
      'Hasta 5 sedes con permisos por sede',
      'Hasta 10 usuarios con roles Admin, Operario y Colaborador (solo consulta)',
      'Herramientas (estado, último mantenimiento y su costo)',
      'Exportación CSV por módulo, con aprobación por solicitud',
      'Finanzas intermedia: costo y margen por lote, ranking rentabilidad, alertas costo > ingreso, vista por sede y consolidada',
      'Proveedores y compras',
      'Implementación en 3 a 5 días',
    ],
    cta: 'Quiero el plan Profesional',
    ctaHref: '/#demo',
    featured: true,
    operationSize: 'medium',
  },
  {
    name: 'Enterprise',
    desc: 'Para empresas con múltiples sedes, grupos empresariales y cooperativas.',
    priceMain: 'COP $10.000.000',
    priceSub: '/mes',
    priceIsLabel: false,
    priceNote: '* Precio base · plan personalizado según tu operación',
    features: [
      'Visibilidad consolidada de toda tu operación multifinca',
      'Todo lo de Profesional +',
      'Todos los módulos (incluida Finanzas avanzada)',
      'Finanzas Enterprise: registro de pérdidas por causa (enfermedad, mortalidad, desperdicio) dentro del P&L',
      'Reportes a medida y API',
      'Base para integración DIAN/NIIF',
      'Usuarios y sedes ilimitados',
      'Soporte prioritario: respuesta en máximo 24 h',
      'Implementación dedicada: onboarding con el equipo',
      'Revisiones trimestrales de optimización y roadmap',
      'Plazo de implementación personalizado',
    ],
    cta: 'Quiero el plan Enterprise',
    ctaHref: '/#demo',
    featured: false,
    operationSize: 'large',
  },
];

export interface ImpactRow {
  /** How it works today (the "before" column). */
  before: string;
  /** How it works with TerraCore (the "after" column). */
  after: string;
}

export const IMPACT_ROWS: ImpactRow[] = [
  { before: 'Excel, cuadernos y WhatsApp', after: 'Todo en un solo lugar' },
  {
    before: 'Información en la cabeza de una persona',
    after: 'Datos accesibles por todo el equipo',
  },
  { before: 'Compras de urgencia', after: 'Alertas antes de que se acabe el stock' },
  { before: 'Vacunas vencidas', after: 'Recordatorios automáticos' },
  { before: '"Creo que…" para decidir', after: 'Números reales para decidir' },
  { before: 'Pérdidas sin saber por qué', after: 'Trazabilidad completa por lote y animal' },
];

export interface Benefit {
  /** Iconify icon name (e.g. "lucide:wifi"). */
  icon: string;
  /** Benefit heading. */
  title: string;
  /** Supporting sentence. */
  desc: string;
}

export const BENEFITS: Benefit[] = [
  {
    icon: 'lucide:wifi',
    title: 'Funciona offline en la finca',
    desc: 'Registra en el corral aunque no haya señal. Se sincroniza solo cuando vuelve la red.',
  },
  {
    icon: 'lucide:clock',
    title: 'En marcha en tu primera semana',
    desc: 'Sin consultores, sin meses de implementación. En tu primera semana ya tienes datos reales.',
  },
  {
    icon: 'lucide:users',
    title: 'Pensado para varios roles',
    desc: 'El administrador gestiona usuarios, sedes y suscripción. El operario registra en el campo. El colaborador consulta (planes Profesional y Enterprise). Todos sobre la misma información.',
  },
  {
    icon: 'lucide:bar-chart-2',
    title: 'Decisiones con datos reales',
    desc: 'Producción por mes, consumo de insumos por lote y, en Profesional y Enterprise, costo y margen por lote. Lo que antes era suposición, ahora es un número.',
  },
  {
    icon: 'lucide:alert-circle',
    title: 'Nada se te pasa',
    desc: 'Vacunas que vencen, stock bajo, animales en tratamiento. La alerta llega antes de que sea un problema.',
  },
  {
    icon: 'lucide:leaf',
    title: 'En español, para el campo',
    desc: 'Sin jerga técnica. Sin términos en inglés. Hablamos de lotes, dosis, kilos y unidades, como en tu finca.',
  },
  {
    icon: 'lucide:handshake',
    title: 'Construido con productores colombianos',
    desc: 'TerraCore nació de entrevistas y trabajo directo con productores de Urabá, nuestro foco actual. Desde ahí crecemos hacia Antioquia (café y ganado) y Cundinamarca (papa y hortalizas): una herramienta diseñada desde las necesidades reales de la finca.',
  },
];

export interface FaqItem {
  q: string;
  a: string;
}

// Single source of truth for the FAQ: rendered by FAQSection.astro (visible
// accordion) and by index.astro (FAQPage JSON-LD schema). Keep visible copy and
// schema in sync by editing here only.
export const FAQ: FaqItem[] = [
  {
    q: '¿Cuánto tiempo toma implementar TerraCore?',
    a: 'Depende del plan. En Semilla arrancas en 24 horas: importas tu inventario desde Excel, defines usuarios y empiezas a registrar. En Profesional toma de 3 a 5 días, con sesiones de onboarding y migración de tus historiales. En Enterprise el despliegue es personalizado según el número de sedes e integraciones que necesites.',
  },
  {
    q: '¿Cuánto cuesta?',
    a: 'Desde $2.5M COP/mes según el tamaño de tu operación. El precio definitivo se confirma en una llamada, cuando conocemos tu número de sedes, usuarios y módulos. Pago mensual, sin permanencia forzada.',
  },
  {
    q: '¿Qué diferencia hay entre los planes?',
    a: 'Semilla (1 sede, 5 usuarios) cubre animales, cultivos, salud animal, producción, insumos, dashboard y finanzas de solo lectura (resumen del mes, histórico y patrimonio estimado). Profesional (hasta 5 sedes, hasta 10 usuarios) suma herramientas, exportación CSV, costos y rentabilidad por lote, proveedores y compras, y el rol Colaborador de solo consulta. Enterprise añade sedes y usuarios ilimitados, registro de pérdidas, vista consolidada multifinca, reportes a medida, API y soporte prioritario. Ves solo los módulos de tu operación (ganadera, agrícola o mixta). El detalle completo está en la sección de Planes.',
  },
  {
    q: '¿Puedo cancelar en cualquier momento?',
    a: 'Sí. Sin penalidades ni letras pequeñas: el administrador la solicita desde la plataforma (o nos escribes), la cancelación toma efecto 30 días después del aviso y no se cobra ninguna renovación mientras tanto.',
  },
  {
    q: '¿Funciona si en mi finca no hay buena señal?',
    a: 'Sí, en los módulos de campo. Animales, Salud Animal, Producción, Insumos y Herramientas guardan lo que registres sin internet y sincronizan cuando vuelva la señal; mientras tanto quedan guardados en tu dispositivo. Cultivos, Finanzas, Sedes y el dashboard requieren conexión.',
  },
  {
    q: '¿Puedo migrar desde Excel?',
    a: 'Sí. Tenemos plantillas de importación CSV para animales, cultivos, insumos, herramientas (planes Profesional y Enterprise), producción e historiales sanitarios. La migración está incluida en planes Profesional y Enterprise. En Semilla te damos las plantillas y lo haces tú mismo.',
  },
  {
    q: '¿Qué tipos de finca soporta?',
    a: 'Si produces en ella, TerraCore lo registra. Bovino (carne y leche), porcino, equino, ovino, caprino, avícola y cultivos como plátano, cacao, maíz y café. Si tu operación combina ganadería y cultivos, mejor: animales, cultivos, lotes, insumos compartidos y herramientas quedan en la misma cuenta. Y si solo produces una de las dos cosas, eliges tu tipo de operación (ganadera, agrícola o mixta) y ves solo los módulos que te corresponden.',
  },
  {
    q: '¿Tiene aplicación móvil?',
    a: 'TerraCore es una PWA (Progressive Web App) optimizada para mobile. La instalas desde el navegador en Android o iOS, sin pasar por el App Store. Funciona offline, con botones grandes y captura rápida pensada para usarla en el campo.',
  },
  {
    q: '¿Cómo adoptan TerraCore los operarios de campo?',
    a: 'La app está pensada para usarse con guantes y en condiciones de campo: botones grandes, flujo rápido, sin jerga técnica. Los operarios aprenden a registrar en minutos. Si tienes equipo con poca experiencia tecnológica, te acompañamos en el proceso de adopción.',
  },
  {
    q: '¿TerraCore usa mis datos para entrenar modelos de IA?',
    a: 'No. Tu información no se usa para publicidad, no se comparte con terceros y no entrena ningún modelo de inteligencia artificial. Trabajamos bajo la Ley 1581 de 2012. Tus datos son tuyos, y punto.',
  },
  {
    q: '¿Qué pasa con mis datos si dejo de usar TerraCore?',
    a: 'Puedes descargar un export completo en CSV durante los 90 días siguientes al cierre de la cuenta. Después borramos tu información de nuestros servidores. Sin trampas, sin "datos rehén".',
  },
  {
    q: '¿El soporte es en español?',
    a: 'Sí. Nuestro equipo está en Colombia y entiende el contexto agroindustrial local.',
  },
];
