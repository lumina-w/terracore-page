import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import TextAction from '@/components/atoms/TextAction.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

function render(props: Record<string, unknown> = {}, label = 'Iniciar sesión') {
  return container.renderToString(TextAction, { props, slots: { default: label } });
}

describe('TextAction', () => {
  it('defaults to an accent sm button of type button', async () => {
    const html = await render();
    expect(html).toMatch(/^<button/);
    expect(html).toContain('type="button"');
    expect(html).toMatch(/tc-text-action--accent[^"]*tc-text-action--sm/);
  });

  it('renders the inverse tone and the xs size', async () => {
    const html = await render({ tone: 'inverse', size: 'xs' });
    expect(html).toContain('tc-text-action--inverse');
    expect(html).toContain('tc-text-action--xs');
  });

  it('puts the icon before the text', async () => {
    const html = await render({ icon: 'lucide:log-in' });
    expect(html.indexOf('<svg')).toBeGreaterThan(-1);
    expect(html.indexOf('<svg')).toBeLessThan(html.indexOf('Iniciar sesión'));
  });

  it('opens a link to another origin in a new tab', async () => {
    const html = await render({ href: 'https://app.terracoreapp.co/ingresar' });
    expect(html).toMatch(/^<a/);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('keeps a mailto link in the same tab', async () => {
    const html = await render({ href: 'mailto:contact@luminaw.co' });
    expect(html).not.toContain('target="_blank"');
  });
});
