import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Notice from '@/components/molecules/Notice.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

describe('Notice', () => {
  it('puts the icon in a white chip and the slot under the title', async () => {
    const html = await container.renderToString(Notice, {
      props: { title: 'Menos pérdidas', tone: 'brand' },
      slots: { default: 'Detalle' },
    });
    expect(html).toContain('tc-notice--brand');
    expect(html).toContain('tc-notice__chip');
    expect(html).toMatch(/tc-notice__detail[^>]*>\s*Detalle/);
  });

  it('shows a bare icon and the message without a title', async () => {
    const html = await container.renderToString(Notice, {
      props: { tone: 'warning', role: 'status' },
      slots: { default: 'Mensaje' },
    });
    expect(html).toContain('tc-notice__icon');
    expect(html).not.toContain('tc-notice__chip');
    expect(html).toContain('role="status"');
  });
});
