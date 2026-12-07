import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import ListRow from '@/components/molecules/ListRow.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

describe('ListRow', () => {
  it('renders the icon chip in its tone, the title and the meta line', async () => {
    const html = await container.renderToString(ListRow, {
      props: {
        title: 'Todo en un solo lugar',
        meta: 'Hoy',
        icon: 'lucide:check',
        iconTone: 'success',
      },
    });
    expect(html).toContain('tc-list-row__chip--success');
    expect(html).toContain('Todo en un solo lugar');
    expect(html).toContain('tc-list-row__meta');
  });

  it('renders as a list item without a chip when asked', async () => {
    const html = await container.renderToString(ListRow, { props: { title: 'Fila', as: 'li' } });
    expect(html).toMatch(/^<li[^>]*tc-list-row/);
    expect(html).not.toContain('tc-list-row__chip');
  });
});
