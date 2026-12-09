import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Chip from '@/components/atoms/Chip.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (props: Record<string, unknown>) =>
  container.renderToString(Chip, { props, slots: { default: 'Vacunas' } });

describe('Chip', () => {
  it('renders an idle chip with its text and no count', async () => {
    const html = await render({});
    expect(html).toContain('tc-chip--idle');
    expect(html).toContain('Vacunas');
    expect(html).not.toContain('tc-chip__count');
  });

  it('puts the icon before the text and the count after it', async () => {
    const html = await render({ icon: 'lucide:bell', count: 3, active: true });
    expect(html).toContain('tc-chip--active');
    expect(html.indexOf('<svg')).toBeLessThan(html.indexOf('Vacunas'));
    expect(html).toMatch(/tc-chip__count[^>]*>3</);
  });
});
