Estado al 2026-10-04.

El sitio (landing) no cambió en esta tanda: los cambios del 2026-10-03/04 (sede obligatoria, importación Excel, Hortalizas, WhatsApp, sin exportación en Semilla, descuento local sin internet) se hicieron en terracore-back y terracore-front y están en dev, pendientes de promoción a stg.

Pendiente de revisar en el contenido de la landing (constants.ts y public/llms.txt, fuera del alcance de esta actualización de documentos):

- FAQ "¿Funciona sin internet?": dice que Cultivos, Finanzas, Sedes y el dashboard requieren conexión; hoy todos los módulos funcionan sin internet (solo el pago con tarjeta la necesita).
- FAQ "¿Puedo migrar desde Excel?" y llms.txt: hablan solo de plantillas CSV; ahora se importa también .xlsx.

Flujo git y CI: regla completa en CLAUDE.md § Shared git flow.
