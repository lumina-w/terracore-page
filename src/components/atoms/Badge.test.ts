import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Badge from '@/components/atoms/Badge.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (props: Record<string, unknown> = {}) =>
  container.renderToString(Badge, { props, slots: { default: 'Sin internet' } });

describe('Badge', () => {
  it('defaults to a neutral badge with a decorative dot', async () => {
    const html = await render();
    expect(html).toContain('tc-badge--neutral');
    expect(html).toMatch(/tc-badge__dot[^>]*aria-hidden="true"/);
    expect(html).toContain('Sin internet');
  });

  it.each(['success', 'warning', 'error', 'info', 'neutral', 'brand'])(
    'renders the %s tone',
    async (tone) => {
      expect(await render({ tone })).toContain(`tc-badge--${tone}`);
    },
  );

  it('drops the dot when asked', async () => {
    const html = await render({ dot: false });
    expect(html).not.toContain('tc-badge__dot');
    expect(html).toContain('tc-badge--no-dot');
  });
});
