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
  /** Highlights the card (dark style, accent CTA). Exactly one plan should set this. */
  featured: boolean;
  /** Optional pill shown on the card's top corner (e.g. "Preventa"). */
  badge?: string;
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
      'Roles Administrador y Operario únicamente',
      'Ganadera, agrícola o mixta: ves solo los módulos de tu operación',
      'Panel Central (resultado del mes, alertas, producción y gráficas)',
      'Animales (ficha con sexo, propósito, ubicación, historial y salidas)',
      'Cultivos (13 categorías, ubicación y cierre de ciclo con sus pérdidas)',
      'Salud Animal (vacunación, tratamiento, revisión y cambio de estado, con recordatorio de la próxima dosis)',
      'Producción (lotes con su origen, insumos, horas, salidas y existencias)',
      'Insumos (inventario + alertas de stock)',
      'Finanzas (ventas, gastos, personal, cobros y pagos, resultado del mes e histórico)',
      'Importación desde CSV o Excel con plantillas',
      'Implementación en 24 horas',
    ],
    cta: 'Quiero el plan Semilla',
    ctaHref: '/#demo',
    featured: true,
    operationSize: 'small',
  },
  {
    name: 'Profesional',
    desc: 'Para operaciones mixtas complejas que necesitan saber qué genera y qué cuesta cada lote.',
    priceMain: 'COP $5.000.000',
    priceSub: '/mes',
    priceIsLabel: false,
    priceNote: 'Preventa con lista de espera, sin prueba gratuita',
    features: [
      'Sabe qué lote de producción deja margen y cuál no',
      'Todo lo de Semilla +',
      'Hasta 5 sedes',
      'Hasta 10 usuarios con roles Administrador, Operario y Colaborador (solo consulta)',
      'Herramientas (estado, último mantenimiento y su costo)',
      'Exportación CSV por módulo, con aprobación por solicitud',
      'Finanzas: rentabilidad por lote con su margen y aviso cuando el costo supera el ingreso',
      'Proveedores y compras',
      'Implementación en 3 a 5 días',
    ],
    cta: 'Unirme a la lista de espera',
    ctaHref: '/#demo',
    featured: false,
    badge: 'Preventa',
    operationSize: 'medium',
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
    after: 'Datos compartidos con tu equipo, según su rol',
  },
  { before: 'Compras de urgencia', after: 'Alertas antes de que se acabe el stock' },
  { before: 'Vacunas vencidas', after: 'Recordatorio antes de la próxima dosis' },
  { before: '"Creo que…" para decidir', after: 'Números reales para decidir' },
  {
    before: 'Pérdidas sin saber por qué',
    after: 'Pérdidas de cultivos y de producción registradas',
  },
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
    desc: 'Registra en el corral aunque no haya señal. Lo que guardes se sincroniza cuando vuelve la red, con la app abierta.',
  },
  {
    icon: 'lucide:clock',
    title: 'En marcha en tu primera semana',
    desc: 'Sin consultores, sin meses de implementación. En tu primera semana ya tienes datos reales.',
  },
  {
    icon: 'lucide:users',
    title: 'Pensado para varios roles',
    desc: 'El administrador gestiona usuarios, sedes, finanzas y suscripción. El operario registra en el campo. El colaborador consulta (plan Profesional, en preventa). Todos sobre la misma información.',
  },
  {
    icon: 'lucide:bar-chart-2',
    title: 'Decisiones con datos reales',
    desc: 'Resultado del mes, ventas y gastos, producción por mes y consumo de insumos. En Profesional, además, costo y margen por lote. Lo que antes era suposición, ahora es un número.',
  },
  {
    icon: 'lucide:alert-circle',
    title: 'Nada se te pasa',
    desc: 'Próximas dosis de vacunas, stock bajo y animales enfermos. La alerta llega antes de que sea un problema.',
  },
  {
    icon: 'lucide:leaf',
    title: 'En español, para el campo',
    desc: 'Sin jerga técnica. Sin términos en inglés. Hablamos de lotes, dosis, kilos y unidades, como en tu finca.',
  },
  {
    icon: 'lucide:handshake',
    title: 'Construido con productores colombianos',
    desc: 'TerraCore nació de entrevistas y trabajo directo con productores de Urabá, nuestro foco actual: una herramienta diseñada desde las necesidades reales de la finca.',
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
    a: 'Depende del plan. En Semilla arrancas en 24 horas: importas tus registros desde CSV o Excel con nuestras plantillas, defines usuarios y empiezas a registrar. Profesional está en preventa: cuando abra, su puesta en marcha tomará de 3 a 5 días, con los módulos adicionales y la validación de tus flujos.',
  },
  {
    q: '¿Cuánto cuesta?',
    a: 'Semilla cuesta COP $2.500.000 al mes y empieza con 14 días de prueba sin tarjeta. Profesional, en preventa con lista de espera, costará COP $5.000.000 al mes. El cobro es cada 30 días con tarjeta, sin permanencia forzada.',
  },
  {
    q: '¿Qué diferencia hay entre los planes?',
    a: 'Semilla (1 sede, 5 usuarios, roles Administrador y Operario) cubre Panel Central, animales, cultivos, salud animal, producción, insumos y finanzas: ventas, gastos, personal, cobros y pagos, resultado del mes e histórico. Profesional, en preventa con lista de espera, suma hasta 5 sedes y 10 usuarios, el rol Colaborador de solo consulta, herramientas, exportación CSV con aprobación, rentabilidad por lote, proveedores y compras. Ves solo los módulos de tu operación (ganadera, agrícola o mixta). El detalle completo está en la sección de Planes.',
  },
  {
    q: '¿Puedo cancelar en cualquier momento?',
    a: 'Sí. Sin penalidades ni letras pequeñas: el administrador la solicita desde la plataforma (o nos escribes), la cancelación toma efecto 30 días después del aviso y no se cobra ninguna renovación mientras tanto. Hasta esa fecha sigues con acceso completo y puedes revertirla.',
  },
  {
    q: '¿Funciona si en mi finca no hay buena señal?',
    a: 'Sí. Todos los módulos de registro guardan lo que anotes sin internet y lo sincronizan cuando vuelve la señal, con la app abierta; mientras tanto queda guardado en tu dispositivo. Necesitas conexión para crear la cuenta, ingresar, cambiar la contraseña, usar la app por primera vez en un dispositivo, pagar con tarjeta, anular un lote de producción y subir fotos o documentos.',
  },
  {
    q: '¿Puedo migrar desde Excel?',
    a: 'Sí. El administrador importa animales, cultivos, insumos, producción, salud animal y herramientas (plan Profesional) desde un archivo CSV o Excel (.xlsx), con una plantilla por módulo, y ve el avance mientras se carga. En Semilla descargas las plantillas y lo haces tú mismo.',
  },
  {
    q: '¿Qué tipos de finca soporta?',
    a: 'Si produces en ella, TerraCore lo registra. Bovino (carne y leche), porcino, equino, ovino, caprino y aves, y cultivos en 13 categorías, entre ellas cereales, hortalizas, frutales, raíces y tubérculos y cultivos para bebidas como café y cacao. Si tu operación combina ganadería y cultivos, mejor: animales, cultivos, lotes de producción e insumos compartidos quedan en la misma cuenta. Y si solo produces una de las dos cosas, eliges tu tipo de operación (ganadera, agrícola o mixta) y ves solo los módulos que te corresponden.',
  },
  {
    q: '¿Tiene aplicación móvil?',
    a: 'TerraCore es una aplicación web instalable (PWA) optimizada para el celular. La instalas desde el navegador en Android o iOS, sin pasar por las tiendas de aplicaciones. Funciona sin internet, con botones grandes y captura rápida pensada para usarla en el campo.',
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
    a: 'Cancelar no borra tus datos: cuando la cancelación toma efecto, tu cuenta queda en solo lectura y sigues consultando lo que registraste. En Profesional puedes solicitar la exportación en CSV de tus módulos. Si quieres que eliminemos tu información, lo pides como titular siguiendo nuestra Política de Habeas Data.',
  },
  {
    q: '¿El soporte es en español?',
    a: `Sí. Nuestro equipo está en Colombia, entiende el contexto agroindustrial local y te atiende por WhatsApp (${WHATSAPP_DISPLAY}) y por correo (contact@luminaw.co).`,
  },
];
