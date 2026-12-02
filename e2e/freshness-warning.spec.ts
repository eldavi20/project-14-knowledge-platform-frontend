import { expect, test } from '@playwright/test';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const TEST_EMAIL = process.env.E2E_USER_EMAIL || 'test@example.com';
const TEST_PASSWORD = process.env.E2E_USER_PASSWORD || 'Password123!';

test('displays freshness warning and badge when chat response includes warnings', async ({
  page,
}) => {
  await page.route(`${API_BASE}/api/auth/me`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: '00000000-0000-0000-0000-000000000001',
        user_id: 1,
        email: TEST_EMAIL,
        username: 'e2euser',
        full_name: 'E2E Test User',
        department: 'engineering',
        access_level: 'standard',
        is_active: true,
      }),
    });
  });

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

  await page.goto('/chat');
  await expect(page).toHaveURL(/\/login\?next=%2Fchat/);

  await page.getByLabel('Email').fill(TEST_EMAIL);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/chat/, { timeout: 15000 });

  const input = page.getByTestId('chat-input');
  await input.fill('What is the remote work policy?');
  await page.getByTestId('chat-submit-button').click();

  await expect(
    page.getByText('Source updated over 18 months ago; verify current policy.')
  ).toBeVisible();
  await expect(page.getByText(/Stale/)).toBeVisible();
});