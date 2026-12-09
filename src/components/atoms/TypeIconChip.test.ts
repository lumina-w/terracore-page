import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import TypeIconChip from '@/components/atoms/TypeIconChip.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (props: Record<string, unknown>) =>
  container.renderToString(TypeIconChip, { props: { icon: 'lucide:check', ...props } });

describe('TypeIconChip', () => {
  it('sizes the square and the glyph at 55% of it', async () => {
    const html = await render({ tone: 'success', size: 40 });
    expect(html).toContain('width:40px;height:40px');
    expect(html).toMatch(/<svg[^>]*width="22"/);
    expect(html).toContain('tc-type-icon--success');
  });

  it('is decorative without a label and an image with one', async () => {
    expect(await render({ tone: 'info' })).toMatch(/tc-type-icon[^>]*aria-hidden="true"/);
    const labelled = await render({ tone: 'info', label: 'Vacuna' });
    expect(labelled).toContain('role="img"');
    expect(labelled).toContain('aria-label="Vacuna"');
  });
});
