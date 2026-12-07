import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import IconButton from '@/components/atoms/IconButton.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (props: Record<string, unknown> = {}) =>
  container.renderToString(IconButton, {
    props: { icon: 'lucide:x', 'aria-label': 'Cerrar', ...props },
  });

describe('IconButton', () => {
  it('defaults to a subtle md button with an accessible name', async () => {
    const html = await render();
    expect(html).toMatch(/^<button/);
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Cerrar"');
    expect(html).toMatch(/tc-icon-btn--subtle[^"]*tc-icon-btn--md/);
  });

  it('hides the icon from screen readers and sizes it', async () => {
    const html = await render({ iconSize: 20 });
    expect(html).toMatch(/<svg[^>]*width="20"/);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('renders the variant and size and forwards attributes', async () => {
    const html = await render({ variant: 'inverse', size: 'lg', id: 'close' });
    expect(html).toContain('tc-icon-btn--inverse');
    expect(html).toContain('tc-icon-btn--lg');
    expect(html).toContain('id="close"');
  });
});
