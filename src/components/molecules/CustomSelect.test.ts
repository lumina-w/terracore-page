import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import CustomSelect from '@/components/molecules/CustomSelect.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

describe('CustomSelect', () => {
  it('renders a pill chip trigger (size="sm") with the selected option and popover list', async () => {
    const html = await container.renderToString(CustomSelect, {
      props: {
        value: 'finanzas',
        ariaLabel: 'Módulo del producto',
        size: 'sm',
        options: [
          { value: 'panel', label: 'Panel Central', icon: 'lucide:layout-dashboard' },
          { value: 'finanzas', label: 'Finanzas', icon: 'lucide:dollar-sign', sub: 'Gestión' },
        ],
      },
    });

    expect(html).toContain('tc-select--sm');
    expect(html).toContain('data-cs-trigger');
    expect(html).toMatch(/data-cs-trigger-label[^>]*>Finanzas</);
    expect(html).toMatch(/data-cs-option="finanzas"[^>]*aria-selected="true"/);
    expect(html).toMatch(/data-cs-option="panel"[^>]*aria-selected="false"/);
    expect(html).toContain('Gestión');
  });
});
