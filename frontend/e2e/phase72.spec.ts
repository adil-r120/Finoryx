import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/frontend/screenshots/phase-7-2');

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

test.describe('Phase 7.2 Live Financial Dashboard Verification', () => {
  test('verifies improved login, customer transfer, history, account, admin, analyst, and 10 viewports', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Improved login at 1366x768 (verify sign-in button fits in initial viewport)
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/login');
    const signInBtn = page.getByRole('button', { name: /sign in/i });
    await expect(signInBtn).toBeVisible();
    const box = await signInBtn.boundingBox();
    expect(box).not.toBeNull();
    expect((box?.y ?? 9999) + (box?.height ?? 0)).toBeLessThanOrEqual(768);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login-improved-desktop.png') });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
    }

    // 2. Sign in as seeded demo_customer_01 (₹2,500.00 opening balance)
    const custPass = process.env.E2E_DEMO_CUST_PASS!;
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByLabel(/username or email/i).fill('demo_customer_01');
    await page.getByLabel(/^password$/i).fill(custPass);
    await signInBtn.click();

    await expect(page).toHaveURL(/\/customer/);
    await expect(page.getByText('₹2,500.00')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-overview-light.png'), fullPage: true });

    // Dark mode customer overview
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-overview-dark.png'), fullPage: true });
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // Tablet & Mobile customer overview
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'tablet-dashboard.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-overview-mobile.png'), fullPage: true });

    // 3. Navigate to Transfer Money and send ₹250.00 to demo_customer_02
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByRole('link', { name: 'Transfer Money' }).first().click();
    await expect(page).toHaveURL(/\/transfer/);

    const recipientId = process.env.E2E_DEMO_CUST2_ACCOUNT_ID || '2';
    await page.getByLabel(/recipient account id/i).fill(recipientId);
    await page.getByLabel(/amount \(inr\)/i).fill('250.00');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'transfer-form.png'), fullPage: true });

    await page.getByRole('button', { name: /continue to review/i }).click();
    await expect(page.getByText(/review transfer details/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'transfer-review.png'), fullPage: true });

    await page.getByRole('button', { name: /confirm transfer/i }).click();
    await expect(page.getByText(/transfer settled/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'transfer-success.png'), fullPage: true });

    // 4. Transaction History & Details Drawer
    await page.getByRole('button', { name: /view transactions/i }).click();
    await expect(page).toHaveURL(/\/transactions/);
    await expect(page.getByText('-₹250.00').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'transaction-history.png'), fullPage: true });

    await page.getByRole('button', { name: /details/i }).first().click();
    await expect(page.getByRole('dialog', { name: /transaction details/i })).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'transaction-details.png'), fullPage: true });
    await page.keyboard.press('Escape');

    // 5. My Account
    await page.getByRole('link', { name: 'My Account' }).click();
    await expect(page).toHaveURL(/\/account/);
    await expect(page.getByText('₹2,250.00')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'my-account.png'), fullPage: true });

    // Sign out customer
    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // 6. Admin Overview
    await page.getByLabel(/username or email/i).fill('demo_admin');
    await page.getByLabel(/^password$/i).fill(process.env.E2E_DEMO_ADMIN_PASS!);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Administrator Overview')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-overview.png'), fullPage: true });
    await page.getByRole('button', { name: /sign out/i }).first().click();

    // 7. Analyst Overview
    await page.getByLabel(/username or email/i).fill('demo_analyst');
    await page.getByLabel(/^password$/i).fill(process.env.E2E_DEMO_ANALYST_PASS!);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/analyst/);
    await expect(page.getByText('Analyst Workspace')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'analyst-overview.png'), fullPage: true });
    await page.getByRole('button', { name: /sign out/i }).first().click();

    expect(pageErrors).toEqual([]);
  });
});
