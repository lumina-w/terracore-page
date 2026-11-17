import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { OPERATION_SIZES } from '../../api/lead';
import Impacto from '../components/organisms/Impacto.astro';
import { BENEFITS, FAQ, IMPACT_ROWS, PLANS } from './constants';

// Pins the landing copy to what the product does (plan limits, roles, trial,
// cancellation, data kept after cancelling) and keeps the public text files
// that restate it (llms.txt, SECURITY.md, CLAUDE.md) from drifting away from it.
// Reference: branch feature/app-improvements of terracore-back and
// terracore-front. Evidence for each figure:
//   sedes / usuarios: backend/core/plan_limits.py (1/5, 5/10)
//   roles:     backend/accounts/serializers_users.py (_validate_role_for_plan)
//   export:    backend/exports/views.py (Profesional and up)
//   finanzas:  backend/finance/views.py (Semilla writes sales, expenses,
//              workers, work logs and payments; batch costs, suppliers and
//              purchases are Profesional and up); front src/features/finance/tabs.ts
//   vacunas:   backend/health/models.py (expires_at is the next dose date) and
//              backend/notifications/services.py (next-dose reminders)
//   cancelar:  backend/core/middleware.py (a cancelled account stays read only)
// Offer: Semilla available, Profesional in presale with a waiting list, no
// Enterprise (terracore-docs docs/commercial.md, "Oferta").

const read = (relative: string) =>
  readFileSync(new URL(`../../${relative}`, import.meta.url), 'utf8');

const plan = (name: string) => {
  const found = PLANS.find((p) => p.name === name);
  if (!found) throw new Error(`plan ${name} not found`);
  return found;
};

const featureText = (name: string) => plan(name).features.join('\n');

describe('plan limits and roles', () => {
  it('Semilla: 1 sede, 5 usuarios, roles Administrador y Operario', () => {
    const text = featureText('Semilla');
    expect(text).toContain('1 sede · 5 usuarios máximo');
    expect(text).toContain('Roles Administrador y Operario únicamente');
  });

  it('Profesional: hasta 5 sedes, hasta 10 usuarios, con rol Colaborador', () => {
    const text = featureText('Profesional');
    expect(text).toContain('Hasta 5 sedes');
    expect(text).toContain('Hasta 10 usuarios');
    expect(text).toContain('Colaborador');
  });

  it('offers only Semilla and Profesional, with Profesional in presale', () => {
    expect(PLANS.map((p) => p.name)).toEqual(['Semilla', 'Profesional']);
    const pro = plan('Profesional');
    expect(pro.badge).toBe('Preventa');
    expect(pro.priceNote).toMatch(/Preventa con lista de espera/);
    expect(pro.cta).toMatch(/lista de espera/);
    expect(PLANS.filter((p) => p.featured).map((p) => p.name)).toEqual(['Semilla']);
  });

  it('never mentions an Enterprise plan in the landing or its public pages', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]);
    expect(everything).not.toMatch(/Enterprise/);
    for (const file of [
      'public/llms.txt',
      'src/pages/index.astro',
      'src/pages/soporte.astro',
      'src/pages/terminos.astro',
      'src/components/organisms/Pricing.astro',
      'src/components/organisms/Benefits.astro',
      'src/components/organisms/SecuritySection.astro',
    ]) {
      expect(read(file), file).not.toMatch(/Enterprise/);
    }
  });

  it('never states the old Profesional limits (3 sedes, 15 usuarios)', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]);
    expect(everything).not.toMatch(/3 sedes|15 usuarios|15 personas/);
  });

  it('each plan CTA preselects the operation size that matches its limits', () => {
    expect(plan('Semilla').operationSize).toBe('small');
    expect(plan('Profesional').operationSize).toBe('medium');

    const label = (value: string) => OPERATION_SIZES.find((s) => s.value === value)?.label ?? '';
    expect(label('small')).toMatch(/1 sede.*5 personas/);
    expect(label('medium')).toMatch(/5 sedes.*10 personas/);
  });

  it('keeps the agreed monthly prices', () => {
    expect(plan('Semilla').priceMain).toBe('COP $2.500.000');
    expect(plan('Profesional').priceMain).toBe('COP $5.000.000');
  });
});

describe('modules by plan', () => {
  it('lists Cultivos and the operation type on Semilla, as the product has them in every plan', () => {
    const text = featureText('Semilla');
    expect(text).toContain('Cultivos');
    expect(text).toMatch(/ganadera, agrícola o mixta/i);
  });

  it('gates Herramientas, CSV export and Finanzas detail by plan', () => {
    expect(featureText('Semilla')).not.toContain('Herramientas');
    expect(featureText('Semilla')).not.toMatch(/Exportación CSV/);
    expect(featureText('Profesional')).toContain('Herramientas');
    expect(featureText('Profesional')).toContain('Exportación CSV por módulo, con aprobación');
    expect(featureText('Profesional')).toContain('Proveedores y compras');
  });

  it('Semilla Finanzas records sales, expenses, workers and payments, not read only', () => {
    const text = featureText('Semilla');
    expect(text).toMatch(/Finanzas \(ventas, gastos, personal, cobros y pagos/);
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS]);
    expect(everything).not.toMatch(/solo lectura\)|finanzas de solo lectura|patrimonio estimado/i);
  });

  it('sells profitability (rentabilidad, margen) only in Profesional', () => {
    expect(featureText('Semilla')).not.toMatch(/rentabilidad|margen/i);
    expect(featureText('Profesional')).toMatch(/rentabilidad por lote/);
  });

  it('calls the dashboard by the name the app shows: Panel Central', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS]);
    expect(everything).toContain('Panel Central');
    expect(everything).not.toMatch(/\bDashboard\b/);
    expect(read('src/components/organisms/Showcase.astro')).toContain("label: 'Panel Central'");
  });

  it('does not sell an "advanced dashboard": the dashboard is the same in every plan', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS]);
    expect(everything).not.toMatch(/dashboard avanzado|dashboard básico/i);
  });

  it('does not list production "eventos", which the product does not have', () => {
    expect(featureText('Semilla')).not.toMatch(/eventos/i);
  });

  it('does not promise per-animal feed consumption or a "dueño" role', () => {
    const benefits = JSON.stringify(BENEFITS);
    expect(benefits).not.toMatch(/por animal/);
    expect(benefits).not.toMatch(/dueño/i);
  });
});

describe('what is sold exists in the product', () => {
  // Pending in the product (back docs/API.md "Fuera de alcance"): custom
  // reports, integrations API and DIAN/NIIF. They must not be sold yet.
  it('does not sell custom reports, an integrations API or DIAN/NIIF', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]);
    expect(everything).not.toMatch(/reportes a medida|\bAPI\b|\bDIAN\b|\bNIIF\b/i);
    expect(read('public/llms.txt')).not.toMatch(/reportes a medida|\bAPI\b|\bDIAN\b|\bNIIF\b/i);
  });

  it('says every module works offline and names what needs a connection', () => {
    const item = FAQ.find((f) => f.q.includes('buena señal'));
    expect(item?.a).toContain('Todos los módulos');
    expect(item?.a).toContain('pagar con tarjeta');
    expect(item?.a).toMatch(/ingresar/);
    expect(item?.a).toMatch(/anular un lote/);
    expect(item?.a).not.toMatch(/requieren conexión|Lo único que necesita/);
  });

  it('talks about the next dose, which is the date the product keeps and reminds', () => {
    const modules = read('src/components/organisms/Modules.astro');
    expect(modules).toMatch(/próxima dosis/i);
    expect(modules).not.toMatch(/Vencimiento de la vacuna|fecha de vencimiento|agenda el refuerzo/);
  });

  it('says import takes CSV or Excel files', () => {
    const item = FAQ.find((f) => f.q.includes('Excel'));
    expect(item?.a).toMatch(/CSV o Excel/);
    expect(read('public/llms.txt')).toMatch(/CSV o Excel/);
  });

  it('does not make promises the product or the docs do not back', () => {
    const landing = [
      JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]),
      read('src/components/organisms/Hero.astro'),
      read('src/components/organisms/Modules.astro'),
      read('src/components/organisms/SecuritySection.astro'),
      read('src/components/organisms/CTAFooter.astro'),
      read('src/components/organisms/Pricing.astro'),
      read('src/pages/soporte.astro'),
      read('public/llms.txt'),
    ].join('\n');
    expect(landing).not.toMatch(
      /cada noche|Copia de seguridad|Trazabilidad completa|uso real|crecemos hacia|Pedido programado|en el dashboard|24 ?h\b|respuesta en máximo 24|datos de fincas reales|se confirma en una llamada|IVA no incluido|animales en tratamiento/i,
    );
  });
});

describe('trial and cancellation', () => {
  it('Semilla shows the 14-day trial without card', () => {
    expect(plan('Semilla').priceNote).toBe('Prueba de 14 días sin tarjeta');
  });

  it('the cancellation FAQ states the 30-day notice and no charges in the meantime', () => {
    const item = FAQ.find((f) => f.q.includes('cancelar'));
    expect(item?.a).toContain('30 días');
    expect(item?.a).toContain('no se cobra ninguna renovación');
  });
});

describe('data after cancelling is described the same in the landing and the legal pages', () => {
  // The product keeps a cancelled account read only and deletes nothing; there
  // is no 90-day download window or purge (terracore-docs docs/commercial.md,
  // "No autorizados").
  const faqRetention = FAQ.find((f) => f.q.includes('dejo de usar TerraCore'));

  it('FAQ and SecuritySection say cancelling does not delete and the account goes read only', () => {
    const security = read('src/components/organisms/SecuritySection.astro');
    for (const text of [faqRetention?.a ?? '', security]) {
      expect(text).toMatch(/no borra/);
      expect(text).toMatch(/solo lectura/);
      expect(text).not.toMatch(/90\s+días|48\s*(h|horas)/);
    }
  });

  it('Términos and Privacidad no longer promise a 90-day download and deletion', () => {
    for (const file of ['src/pages/terminos.astro', 'src/pages/privacidad.astro']) {
      const text = read(file);
      expect(text, file).not.toMatch(/noventa \(90\)\s+días|descargar todo durante 90/);
      expect(text, file).toMatch(/solo lectura/);
    }
  });

  it('Privacidad and Habeas Data cover the optional data the app collects', () => {
    for (const file of ['src/pages/privacidad.astro', 'src/pages/habeas-data.astro']) {
      const text = read(file);
      expect(text, file).toMatch(/ubicación aproximada/);
      expect(text, file).toMatch(/verificación de identidad/);
      expect(text, file).toMatch(/avisos en el dispositivo/);
    }
    expect(read('src/pages/privacidad.astro')).toMatch(/Open-Meteo/);
  });
});

describe('copy rules', () => {
  it('has no em-dash in any visible landing copy', () => {
    const copy = JSON.stringify([PLANS, IMPACT_ROWS, BENEFITS, FAQ]);
    expect(copy).not.toContain(String.fromCharCode(0x2014)); // U+2014
  });

  it('the header login link points at the route the app serves (/ingresar)', () => {
    const header = read('src/components/organisms/Header.astro');
    expect(header).toContain('https://app.terracoreapp.co/ingresar');
    expect(header).not.toContain('app.terracoreapp.co/login');
  });
});

describe('crops named in the landing', () => {
  // Crops are 13 categories plus a free-text name (back crops/models.py
  // Crop.Type, front src/features/cultivos/types.ts): any crop can be
  // registered under its category.
  it('Impacto names crops as examples of agriculture', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Impacto);
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toMatch(/agricultura como [^.]*plátano/);
  });

  it('the FAQ speaks of the 13 crop categories', () => {
    const item = FAQ.find((f) => f.q.includes('tipos de finca'));
    expect(item?.a).toMatch(/13 categorías/);
  });
});

describe('public text files', () => {
  it('llms.txt restates the current limits and none of the removed claims', () => {
    const llms = read('public/llms.txt');
    expect(llms).toMatch(/hasta 5 sedes/);
    expect(llms).toMatch(/hasta 10 usuarios/);
    expect(llms).toMatch(/preventa con lista de espera/);
    expect(llms).not.toMatch(
      /3 sedes|15 usuarios|GlobalG\.A\.P|despachos|videollamada|dashboard avanzado/i,
    );
  });

  it('SECURITY.md covers the email provider api/lead.ts actually calls', () => {
    const lead = read('api/lead.ts');
    const security = read('SECURITY.md');
    expect(lead).toContain('https://api.brevo.com/v3/smtp/email');
    expect(security).toContain('Brevo');
    expect(security).toContain('Supabase');
    expect(security).not.toMatch(/trufflehog/i);
  });

  it('CLAUDE.md only cites unit test files that exist', () => {
    const cited = new Set(read('CLAUDE.md').match(/`(?:src|api)\/[\w./-]+\.test\.ts`/g) ?? []);
    expect(cited.size).toBeGreaterThan(0);
    for (const ref of cited) {
      const path = ref.slice(1, -1);
      expect(() => readFileSync(new URL(`../../${path}`, import.meta.url)), path).not.toThrow();
    }
  });
});
