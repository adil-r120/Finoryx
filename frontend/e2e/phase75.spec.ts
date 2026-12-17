import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/frontend/screenshots/phase-7-5');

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

test.describe('Phase 7.5 Admin Management, Security Dashboard, Profile, Settings & Final Polish E2E', () => {
  test('verifies full customer, admin, and analyst journeys across 10 viewports and captures 16 screenshots', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const adminPass = process.env.E2E_DEMO_ADMIN_PASS!;
    const analystPass = process.env.E2E_DEMO_ANALYST_PASS!;
    const syntheticUser = `e2e_u_${Date.now().toString().slice(-6)}`;
    const syntheticPass1 = 'SynthPass#75A!';
    const syntheticPass2 = 'SynthPass#75B!';

    // ------------------------------------------------------------------
    // 1. CUSTOMER JOURNEY (Register -> Login -> Profile -> Settings -> Password Change)
    // ------------------------------------------------------------------
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/register');
    await page.getByLabel(/username/i).fill(syntheticUser);
    await page.getByLabel(/email/i).fill(`${syntheticUser}@example.com`);
    await page.getByLabel(/^password$/i).fill(syntheticPass1);
    await page.getByLabel(/confirm password/i).fill(syntheticPass1);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await signIn(page, syntheticUser, syntheticPass1);
    await expect(page).toHaveURL(/\/customer/);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'final-customer-dashboard.png'), fullPage: true });

    // Customer cannot access /admin/users or /admin/security-logs
    await page.evaluate(() => window.history.pushState({}, '', '/admin/users'));
    await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
    await expect(page.getByText(/access denied/i)).toBeVisible();
    await page.getByRole('link', { name: /go to my workspace/i }).click();
    await expect(page).toHaveURL(/\/customer/);

    // Customer Profile
    await page.getByRole('link', { name: 'Profile' }).first().click();
    await expect(page).toHaveURL(/\/profile/);
    await expect(page.getByText(syntheticUser).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-profile.png'), fullPage: true });

    // Settings (Light, Dark, Mobile, Password Change)
    await page.getByRole('link', { name: 'Settings' }).first().click();
    await expect(page).toHaveURL(/\/settings/);
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'settings-light.png'), fullPage: true });

    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'settings-dark.png'), fullPage: true });
    await page.getByRole('button', { name: 'Light', exact: true }).click();

    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-settings.png'), fullPage: true });

    // Change password & verify redirect to /login
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'change-password.png'), fullPage: true });
    await page.getByLabel('Current password', { exact: true }).fill(syntheticPass1);
    await page.getByLabel('New password', { exact: true }).fill(syntheticPass2);
    await page.getByLabel('Confirm new password', { exact: true }).fill(syntheticPass2);
    await page.getByRole('button', { name: /update password/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // Sign back in with new password, then sign out
    await signIn(page, syntheticUser, syntheticPass2);
    await expect(page).toHaveURL(/\/customer/);
    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // ------------------------------------------------------------------
    // 2. ADMIN JOURNEY (Overview -> User Management -> Deactivate/Reactivate -> Security Logs)
    // ------------------------------------------------------------------
    await signIn(page, 'demo_admin', adminPass);
    await expect(page).toHaveURL(/\/admin/);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'final-admin-dashboard.png'), fullPage: true });

    // User Management (/admin/users)
    await page.getByRole('link', { name: 'User Management' }).first().click();
    await expect(page).toHaveURL(/\/admin\/users/);
    await expect(page.getByText('Total Registered Users')).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-user-management.png'), fullPage: true });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByLabel('Search').fill(syntheticUser);
    await expect(page.getByText(syntheticUser).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-user-management.png'), fullPage: true });

    // Open UserDetailsDrawer
    await page.getByRole('button', { name: /details/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-user-details.png'), fullPage: true });
    await page.keyboard.press('Escape');

    // Deactivate synthetic user
    await page.getByRole('button', { name: /^deactivate$/i }).first().click();
    await expect(page.getByText('Deactivate account?')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-account-confirmation.png'), fullPage: true });
    await page.getByRole('button', { name: 'Deactivate account' }).click();
    await expect(page.getByText(`${syntheticUser} has been deactivated.`)).toBeVisible();

    // Reactivate synthetic user
    await page.getByRole('button', { name: /^activate$/i }).first().click();
    await expect(page.getByText('Activate account?')).toBeVisible();
    await page.getByRole('button', { name: 'Activate account' }).click();
    await expect(page.getByText(`${syntheticUser} has been activated.`)).toBeVisible();

    // Security Logs (/admin/security-logs)
    await page.getByRole('link', { name: 'Security Logs' }).first().click();
    await expect(page).toHaveURL(/\/admin\/security-logs/);
    await expect(page.getByText('Successful Sign-ins')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-security-dashboard.png'), fullPage: true });

    // Mobile security logs
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-security-logs.png'), fullPage: true });

    // Security event details drawer
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByRole('button', { name: /details/i }).first().click();
    await expect(page.getByRole('dialog', { name: 'Security event details' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'security-event-details.png'), fullPage: true });
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // ------------------------------------------------------------------
    // 3. ANALYST JOURNEY (Overview -> Profile -> Restricted Route Check)
    // ------------------------------------------------------------------
    await signIn(page, 'demo_analyst', analystPass);
    await expect(page).toHaveURL(/\/analyst/);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'final-analyst-dashboard.png'), fullPage: true });

    await page.getByRole('link', { name: 'Profile' }).first().click();
    await expect(page).toHaveURL(/\/profile/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'analyst-profile.png'), fullPage: true });

    // Analyst cannot access /admin/users
    await page.evaluate(() => window.history.pushState({}, '', '/admin/users'));
    await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
    await expect(page.getByText(/access denied/i)).toBeVisible();
    await page.getByRole('link', { name: /go to my workspace/i }).click();
    await expect(page).toHaveURL(/\/analyst/);

    await page.getByRole('button', { name: /sign out/i }).first().click();
    expect(pageErrors).toEqual([]);
  });
});
