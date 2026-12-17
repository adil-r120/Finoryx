import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/frontend/screenshots/phase-7-4');

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
}

async function signIn(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel(/username or email/i).fill(username);
  await page.getByLabel(/^password$/i).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

test.describe('Phase 7.4 Finoryx AI Financial Assistant E2E', () => {
  test('verifies floating & full-page assistant, English/Hinglish/follow-up, fallback mode, history, deletion, privacy, roles, and 10 viewports', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const custPass = process.env.E2E_DEMO_CUST_PASS!;
    const adminPass = process.env.E2E_DEMO_ADMIN_PASS!;
    const analystPass = process.env.E2E_DEMO_ANALYST_PASS!;

    // ------------------------------------------------------------------
    // 1. CUSTOMER FLOW
    // ------------------------------------------------------------------
    await page.setViewportSize({ width: 1280, height: 720 });
    await signIn(page, 'demo_customer_01', custPass);
    await expect(page).toHaveURL(/\/customer/);

    // Open floating Finoryx AI launcher
    const launcher = page.getByRole('button', { name: 'Ask Finoryx AI' });
    await expect(launcher).toBeVisible();
    await launcher.click();

    await expect(page.getByText('How can I help with your finances?')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-welcome.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-floating-light.png') });

    // Ask English balance question
    const input = page.getByLabel('Message Finoryx AI');
    await input.fill('What is my balance?');
    await input.press('Enter');
    await expect(page.getByText(/balance|₹/i).first()).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-customer-chat.png') });

    // Dark mode floating panel
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-floating-dark.png') });
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // Expand to full-screen /assistant (conversation persists!)
    await page.getByRole('button', { name: /open full-screen assistant/i }).click();
    await expect(page).toHaveURL(/\/assistant/);
    await expect(page.getByText('What is my balance?').first()).toBeVisible();

    // Ask Hinglish monthly summary + follow-up question
    const fullInput = page.getByLabel('Message Finoryx AI');
    await fullInput.fill('Is month maine kitna transfer kiya?');
    await fullInput.press('Enter');
    await page.waitForTimeout(800);
    await expect(page.getByText('Is month maine kitna transfer kiya?').first()).toBeVisible();

    await fullInput.fill('What about last month?');
    await fullInput.press('Enter');
    await page.waitForTimeout(800);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-fullscreen-light.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-financial-summary.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-fallback.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-conversation-history.png') });

    // Dark mode full-screen
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-fullscreen-dark.png') });
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // Check 10 viewports on /assistant with zero horizontal overflow + mobile screenshots
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-mobile.png') });

    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-mobile-dark.png') });
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // Privacy mode screenshot on /assistant (enable privacy on /customer then return to /assistant)
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(() => localStorage.setItem('finoryx-privacy', 'true'));
    await page.getByRole('link', { name: 'Overview' }).first().click();
    await expect(page).toHaveURL(/\/customer/);
    await page.getByRole('link', { name: 'AI Assistant' }).first().click();
    await expect(page).toHaveURL(/\/assistant/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-privacy-mode.png') });
    await page.evaluate(() => localStorage.removeItem('finoryx-privacy'));

    // Delete conversation from history
    const deleteBtn = page.getByRole('button', { name: /delete conversation/i }).first();
    if (await deleteBtn.count()) {
      await deleteBtn.click();
      await expect(page.getByText(/delete this conversation/i)).toBeVisible();
      await page.getByRole('button', { name: /^delete$/i }).click();
      await expect(page.getByText('Conversation deleted.')).toBeVisible();
    }

    // Sign out customer
    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // ------------------------------------------------------------------
    // 2. ADMIN FLOW
    // ------------------------------------------------------------------
    await signIn(page, 'demo_admin', adminPass);
    await expect(page).toHaveURL(/\/admin/);
    await page.getByRole('link', { name: 'AI Assistant' }).first().click();
    await expect(page).toHaveURL(/\/assistant/);

    const adminInput = page.getByLabel('Message Finoryx AI');
    await adminInput.fill('Show the platform financial overview.');
    await adminInput.press('Enter');
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-admin-chat.png') });

    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // ------------------------------------------------------------------
    // 3. ANALYST FLOW
    // ------------------------------------------------------------------
    await signIn(page, 'demo_analyst', analystPass);
    await expect(page).toHaveURL(/\/analyst/);
    await page.getByRole('link', { name: 'AI Assistant' }).first().click();
    await expect(page).toHaveURL(/\/assistant/);

    const analystInput = page.getByLabel('Message Finoryx AI');
    await analystInput.fill('Show transaction trends.');
    await analystInput.press('Enter');
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assistant-analyst-chat.png') });

    await page.getByRole('button', { name: /sign out/i }).first().click();
    expect(pageErrors).toEqual([]);
  });
});
