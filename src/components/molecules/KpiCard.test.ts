import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import KpiCard from '@/components/molecules/KpiCard.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (props: Record<string, unknown>) =>
  container.renderToString(KpiCard, {
    props: { label: 'Animales', icon: 'lucide:bell', ...props },
  });

describe('KpiCard', () => {
  it('renders label, figure and sub with a decorative icon chip', async () => {
    const html = await render({ value: '42', sub: 'activos' });
    expect(html).toContain('Animales');
    expect(html).toMatch(/tc-kpi-card__value[^>]*>\s*42/);
    expect(html).toContain('activos');
    expect(html).toMatch(/tc-kpi-card__chip[^>]*aria-hidden="true"/);
  });

  it('omits the figure when there is no value', async () => {
    const html = await render({ sub: 'solo texto' });
    expect(html).not.toContain('tc-kpi-card__value');
  });

  it('tints warning, danger and accent by default but not success or info', async () => {
    expect(await render({ tone: 'warning' })).toContain('tc-kpi-card--warning');
    expect(await render({ tone: 'danger' })).toContain('tc-kpi-card--danger');
    expect(await render({ tone: 'success' })).not.toContain('tc-kpi-card--success');
    expect(await render({ tone: 'success', tinted: true })).toContain('tc-kpi-card--success');
    expect(await render({ tone: 'primary', tinted: true })).not.toContain('tc-kpi-card--primary');
  });

  it('colours the figure only on a white card', async () => {
    expect(await render({ value: '1', valueTone: 'positive' })).toContain(
      'tc-kpi-card__value--positive',
    );
    expect(await render({ value: '1', valueTone: 'positive', tone: 'warning' })).not.toContain(
      'tc-kpi-card__value--positive',
    );
  });
});
