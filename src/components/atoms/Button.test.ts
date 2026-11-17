import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Button from './Button.astro';
import { BUTTON_SIZES, BUTTON_VARIANTS } from './button-variants';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

function render(props: Record<string, unknown> = {}, label = 'Diagnóstico gratis') {
  return container.renderToString(Button, { props, slots: { default: label } });
}

describe('Button', () => {
  it('defaults to a primary md button of type button', async () => {
    const html = await render();
    expect(html).toMatch(/^<button/);
    expect(html).toContain('type="button"');
    expect(html).toMatch(/class="[^"]*tc-btn--primary[^"]*tc-btn--md/);
    expect(html).toContain('Diagnóstico gratis');
  });

  it.each(BUTTON_VARIANTS)('renders the %s variant class', async (variant) => {
    expect(await render({ variant })).toContain(`tc-btn--${variant}`);
  });

  it.each(BUTTON_SIZES)('renders the %s size class', async (size) => {
    expect(await render({ size })).toContain(`tc-btn--${size}`);
  });

  it('keeps the type and forwards extra attributes', async () => {
    const html = await render({ type: 'submit', id: 'send', 'data-lead-submit': true });
    expect(html).toContain('type="submit"');
    expect(html).toContain('id="send"');
    expect(html).toContain('data-lead-submit');
  });

  it('merges a class passed by the parent', async () => {
    expect(await render({ class: 'nav-demo' })).toMatch(/class="[^"]*tc-btn[^"]*nav-demo/);
  });

  it('adds the full width class only when asked', async () => {
    expect(await render()).not.toContain('tc-btn--full');
    expect(await render({ fullWidth: true })).toContain('tc-btn--full');
  });

  it('renders the icons on each side, hidden from screen readers', async () => {
    const html = await render({ iconLeft: 'lucide:play', iconRight: 'lucide:arrow-right' });
    const label = html.indexOf('Diagnóstico gratis');
    const svgs = [...html.matchAll(/<svg[^>]*aria-hidden="true"/g)].map((m) => m.index ?? -1);
    expect(svgs).toHaveLength(2);
    expect(svgs[0]).toBeLessThan(label);
    expect(svgs[1]).toBeGreaterThan(label);
  });

  it('disables the button and swaps the left icon for a spinner while loading', async () => {
    const html = await render({
      loading: true,
      iconLeft: 'lucide:play',
      iconRight: 'lucide:arrow-right',
    });
    expect(html).toContain('disabled');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('tc-btn__spinner');
    expect(html.match(/<svg/g)).toHaveLength(1);
  });

  it('renders an internal link without opening a new tab', async () => {
    const html = await render({ href: '/#demo' });
    expect(html).toMatch(/^<a/);
    expect(html).toContain('href="/#demo"');
    expect(html).not.toContain('target="_blank"');
    expect(html).not.toContain('type=');
  });

  it('opens an external link in a new tab and announces it', async () => {
    const html = await render({ href: 'https://app.terracoreapp.co' });
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('(abre en una pestaña nueva)');
  });
});
