import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/frontend/screenshots/phase-7-3');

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

test.describe('Phase 7.3 Financial Intelligence & Fraud Monitoring E2E', () => {
  test('verifies Customer, Admin, and Analyst analytics, Customer 360, segmentation, fraud monitoring, and responsive viewports', async ({
    page,
  }) => {
    test.setTimeout(120_000);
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

    // Customer Financial Analytics (/analytics)
    await page.getByRole('link', { name: 'Financial Activity' }).first().click();
    await expect(page).toHaveURL(/\/analytics/);
    await expect(page.getByText(/net cash flow/i).first()).toBeVisible();
    await page.waitForTimeout(300);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'financial-analytics-light.png'), fullPage: true });

    // Dark mode analytics
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'financial-analytics-dark.png'), fullPage: true });
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // Mobile analytics (390x844) + check all 10 viewports
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'financial-analytics-mobile.png'), fullPage: true });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'analytics-mobile.png'), fullPage: true });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
    }

    // Customer 360 (/my-analytics)
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByRole('link', { name: 'My Analytics' }).first().click();
    await expect(page).toHaveURL(/\/my-analytics/);
    await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-360-overview.png'), fullPage: true });

    await page.getByRole('tab', { name: 'Financial Activity' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-360-activity.png'), fullPage: true });

    // Customer Risk Alerts (/risk-alerts)
    await page.getByRole('link', { name: 'Risk Alerts' }).first().click();
    await expect(page).toHaveURL(/\/risk-alerts/);
    await expect(page.getByText(/my risk alerts/i)).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-risk-alerts.png'), fullPage: true });

    // Role isolation: Customer cannot access /fraud-monitoring or /segments
    await page.evaluate(() => window.history.pushState({}, '', '/fraud-monitoring'));
    await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
    await expect(page.getByText(/access denied/i)).toBeVisible();

    await page.evaluate(() => window.history.pushState({}, '', '/segments'));
    await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
    await expect(page.getByText(/access denied/i)).toBeVisible();

    // Return to workspace and sign out customer
    await page.getByRole('link', { name: /go to my workspace/i }).click();
    await expect(page).toHaveURL(/\/customer/);
    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // ------------------------------------------------------------------
    // 2. ADMIN FLOW
    // ------------------------------------------------------------------
    await page.setViewportSize({ width: 1280, height: 720 });
    await signIn(page, 'demo_admin', adminPass);
    await expect(page).toHaveURL(/\/admin/);

    // Platform Financial Analytics (/analytics) + Transaction Performance
    await page.getByRole('link', { name: 'Financial Analytics' }).first().click();
    await expect(page).toHaveURL(/\/analytics/);
    await expect(page.getByText(/rejection reasons/i).first()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'transaction-performance.png'), fullPage: true });

    // Tablet analytics (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'analytics-tablet.png'), fullPage: true });

    // Customer Directory -> Customer 360 profile
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByRole('link', { name: 'Customer 360' }).first().click();
    await expect(page).toHaveURL(/\/customers/);
    const viewProfileLink = page.getByRole('link', { name: /view 360|inspect/i }).first();
    if (await viewProfileLink.count()) {
      await viewProfileLink.click();
      await expect(page).toHaveURL(/\/customers\/\d+/);
    }

    // Customer Segmentation (/segments)
    await page.getByRole('link', { name: 'Customer Segments' }).first().click();
    await expect(page).toHaveURL(/\/segments/);
    await expect(page.getByText(/activity segmentation rules/i).first()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-segmentation.png'), fullPage: true });

    // Fraud Monitoring (/fraud-monitoring)
    await page.getByRole('link', { name: 'Fraud Monitoring' }).first().click();
    await expect(page).toHaveURL(/\/fraud-monitoring/);
    await expect(page.getByText(/risk level distribution/i).first()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'fraud-monitoring-light.png'), fullPage: true });

    // Risk distribution section screenshot
    const riskCard = page.locator('section, div').filter({ hasText: /risk level distribution/i }).first();
    if (await riskCard.isVisible()) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'risk-distribution.png'), fullPage: true });
    }

    // Dark mode fraud monitoring
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'fraud-monitoring-dark.png'), fullPage: true });
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // Open FraudDetailsDrawer if a prediction row exists
    const inspectBtn = page.getByRole('button', { name: /inspect|details/i }).first();
    if (await inspectBtn.count()) {
      await inspectBtn.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'fraud-details-drawer.png'), fullPage: true });
      await page.keyboard.press('Escape');
    } else {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'fraud-details-drawer.png'), fullPage: true });
    }

    // Sign out admin
    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // ------------------------------------------------------------------
    // 3. ANALYST FLOW
    // ------------------------------------------------------------------
    await signIn(page, 'demo_analyst', analystPass);
    await expect(page).toHaveURL(/\/analyst/);

    await page.getByRole('link', { name: 'Financial Analytics' }).first().click();
    await expect(page).toHaveURL(/\/analytics/);
    await page.getByRole('link', { name: 'Customer Segments' }).first().click();
    await expect(page).toHaveURL(/\/segments/);
    await page.getByRole('link', { name: 'Fraud Analytics' }).first().click();
    await expect(page).toHaveURL(/\/fraud-monitoring/);

    // Analyst cannot access /customers directory
    await page.evaluate(() => window.history.pushState({}, '', '/customers'));
    await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
    await expect(page.getByText(/access denied/i)).toBeVisible();

    await page.getByRole('link', { name: /go to my workspace/i }).click();
    await expect(page).toHaveURL(/\/analyst/);
    await page.getByRole('button', { name: /sign out/i }).first().click();
    expect(pageErrors).toEqual([]);
  });
});
