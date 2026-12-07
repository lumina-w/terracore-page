import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Button from '@/components/atoms/Button.astro';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/button-variants';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

function render(props: Record<string, unknown> = {}, label = 'Diagnóstico gratis') {
  return container.renderToString(Button, { props, slots: { default: label } });
}

const svgSizes = (html: string) =>
  [...html.matchAll(/<svg[^>]*width="(\d+)"/g)].map((m) => Number(m[1]));

describe('Button', () => {
  it('has exactly the variants and sizes of the app', () => {
    expect(BUTTON_VARIANTS).toEqual([
      'primary',
      'secondary',
      'tertiary',
      'outline',
      'ghost',
      'danger',
      'danger-solid',
    ]);
    expect(BUTTON_SIZES).toEqual(['sm', 'md', 'lg', 'fab']);
  });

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

  it('puts the icon on the left of the label, hidden from screen readers', async () => {
    const html = await render({ iconLeft: 'lucide:play' });
    const svg = html.search(/<svg[^>]*aria-hidden="true"/);
    expect(svg).toBeGreaterThan(-1);
    expect(svg).toBeLessThan(html.indexOf('Diagnóstico gratis'));
  });

  it('sizes the icon 14 on sm and 16 otherwise, unless told', async () => {
    expect(svgSizes(await render({ iconLeft: 'lucide:play', size: 'sm' }))).toEqual([14]);
    expect(svgSizes(await render({ iconLeft: 'lucide:play' }))).toEqual([16]);
    expect(svgSizes(await render({ iconLeft: 'lucide:play', iconSize: 15 }))).toEqual([15]);
  });

  it('disables the button and swaps the icon for a 14px spinner while loading', async () => {
    const html = await render({ loading: true, iconLeft: 'lucide:play' });
    expect(html).toContain('disabled');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('tc-btn__spinner');
    expect(svgSizes(html)).toEqual([14]);
  });

  it('renders an internal link without opening a new tab', async () => {
    const html = await render({ href: '/#demo' });
    expect(html).toMatch(/^<a/);
    expect(html).toContain('href="/#demo"');
    expect(html).not.toContain('target="_blank"');
    expect(html).not.toContain('type=');
  });

  it('opens an external link in a new tab', async () => {
    const html = await render({ href: 'https://app.terracoreapp.co' });
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
