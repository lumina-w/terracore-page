import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import DataTable from '@/components/molecules/DataTable.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

describe('DataTable', () => {
  it('renders the headers and styles the id, name and number columns', async () => {
    const html = await container.renderToString(DataTable, {
      props: {
        label: 'Animales',
        columns: [
          { label: 'ID', kind: 'id' },
          { label: 'Nombre', kind: 'name' },
          { label: 'Peso', kind: 'number' },
        ],
        rows: [['BOV-001', 'La Canela', '480 kg']],
      },
    });
    expect(html).toContain('aria-label="Animales"');
    expect(html).toMatch(/<th[^>]*>ID<\/th>/);
    expect(html).toMatch(/tc-data-table__id[^>]*>BOV-001/);
    expect(html).toMatch(/tc-data-table__name[^>]*>La Canela/);
    expect(html).toMatch(/tc-data-table__num[^>]*>480 kg/);
  });

  it('draws a status cell as a Badge in its tone', async () => {
    const html = await container.renderToString(DataTable, {
      props: {
        label: 'Herramientas',
        columns: [{ label: 'Condición' }],
        rows: [[{ badge: 'Regular', tone: 'warning' }]],
      },
    });
    expect(html).toContain('tc-badge--warning');
    expect(html).toContain('Regular');
  });
});
