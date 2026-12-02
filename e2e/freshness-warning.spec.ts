import { expect, test } from '@playwright/test';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

test('displays freshness warning and badge when chat response includes warnings', async ({
  page,
}) => {
  await page.route(`${API_BASE}/chat/stream`, async (route) => {
    const sseBody = [
      'event: start\n',
      'data: {"message_id":"msg-e2e-1","session_id":"sess-e2e-1"}\n\n',
      'event: token\n',
      'data: {"delta":"Remote work policy applies to full-time staff."}\n\n',
      'event: warnings\n',
      'data: {"items":[{"type":"stale_source","message":"Source updated over 18 months ago; verify current policy.","document_id":"doc-remote-1","tier":"stale","age_days":560}]}\n\n',
      'event: done\n',
      'data: {"message_id":"msg-e2e-1","created_at":"2026-12-02T16:00:00Z"}\n\n',
    ].join('');

    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: sseBody,
    });
  });

  await page.route(`${API_BASE}/chat/`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        message_id: 'msg-e2e-1',
        session_id: 'sess-e2e-1',
        role: 'assistant',
        content: 'Remote work policy applies to full-time staff.',
        citations: [],
        warnings: [
          {
            type: 'stale_source',
            message: 'Source updated over 18 months ago; verify current policy.',
            document_id: 'doc-remote-1',
            tier: 'stale',
            age_days: 560,
          },
        ],
        created_at: '2026-12-02T16:00:00Z',
      }),
    });
  });

  await page.goto('/');

  const input = page.getByTestId('chat-input');
  await input.fill('What is the remote work policy?');
  await page.getByTestId('chat-submit-button').click();

  await expect(
    page.getByText('Source updated over 18 months ago; verify current policy.')
  ).toBeVisible();
  await expect(page.getByText(/Stale/)).toBeVisible();
});
