import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import SectionCard from '@/components/molecules/SectionCard.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

describe('SectionCard', () => {
  it('renders the title at the requested level with its subtitle', async () => {
    const html = await container.renderToString(SectionCard, {
      props: { title: 'Hoy', subtitle: 'Sin TerraCore', headingLevel: 4 },
    });
    expect(html).toMatch(/<h4[^>]*tc-section-card__title[^>]*>Hoy<\/h4>/);
    expect(html).toContain('Sin TerraCore');
    expect(html).toContain('tc-section-card__head--divided');
  });

  it('skips the header without a title and tints it with a tone', async () => {
    const bare = await container.renderToString(SectionCard, { slots: { default: 'x' } });
    expect(bare).not.toContain('tc-section-card__head');
    const tinted = await container.renderToString(SectionCard, {
      props: { title: 'Ojo', tone: 'warning' },
    });
    expect(tinted).toContain('tc-section-card--warning');
  });
});
