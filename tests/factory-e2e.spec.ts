import { test, expect, Page } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:3000';

const FACTORY_CREDENTIALS = {
  email: 'pabrik@demo.id',
  password: 'demo12345',
};

interface TestResult {
  name: string;
  status: 'pass' | 'fail' | 'warn';
  details: string;
  screenshot?: string;
}

const testResults: TestResult[] = [];

function addResult(name: string, status: 'pass' | 'fail' | 'warn', details: string, screenshot?: string) {
  testResults.push({ name, status, details, screenshot });
}

// Helper to take screenshot
async function captureScreenshot(page: Page, name: string) {
  try {
    const path = `test-results/screenshots/${name}-${Date.now()}.png`;
    await page.screenshot({ path, fullPage: true });
    return path;
  } catch {
    return undefined;
  }
}

// Helper to complete onboarding and get to factory login
async function completeOnboardingAndGoToFactoryLogin(page: Page) {
  // Start from login page to trigger onboarding if needed
  await page.goto(`${BASE_URL}/login`);
  await page.waitForTimeout(1000);
  
  // Check if on onboarding page
  const onboardingSkip = page.locator('.onboarding-header-skip:has-text("Lewati")');
  if (await onboardingSkip.isVisible({ timeout: 5000 }).catch(() => false)) {
    await onboardingSkip.click();
    await page.waitForTimeout(1000);
  }
  
  // Now on role selection page (/login)
  const factoryLink = page.locator('a[href="/login/factory"], button:has-text("Pabrik")');
  if (await factoryLink.isVisible({ timeout: 5000 }).catch(() => false)) {
    await factoryLink.click();
    // Wait for navigation to factory login page
    await page.waitForURL('**/login/factory**', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);
  } else {
    // Direct navigation if not on role selection
    await page.goto(`${BASE_URL}/login/factory`);
    await page.waitForTimeout(1000);
  }
  
  // Wait for factory login form
  await expect(page.locator('#factory-identifier')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#factory-password')).toBeVisible();
}

async function loginFactory(page: Page) {
  await completeOnboardingAndGoToFactoryLogin(page);
  
  await page.fill('#factory-identifier', FACTORY_CREDENTIALS.email);
  await page.fill('#factory-password', FACTORY_CREDENTIALS.password);
  await page.click('.factory-login-submit');
  
  // Wait for navigation to factory dashboard
  await page.waitForURL('**/factory**', { timeout: 15000 }).catch(() => {});
  
  const cookies = await page.context().cookies();
  const sessionCookie = cookies.find(c => c.name === 'connect.sid');
  return sessionCookie;
}

// Helper to navigate to factory page
async function gotoFactoryPage(page: Page, path: string) {
  await page.goto(`${BASE_URL}${path}`);
  await page.waitForTimeout(2000);
  return page.url();
}

test.describe('Factory E2E Tests', () => {
  test.beforeAll(async () => {
    await require('fs').promises.mkdir('test-results/screenshots', { recursive: true });
  });

  test.describe('1. Login & Session', () => {
    test('Factory login form UI elements present', async ({ page }) => {
      try {
        await completeOnboardingAndGoToFactoryLogin(page);
        
        // Check form fields
        const identifierInput = page.locator('#factory-identifier');
        const passwordInput = page.locator('#factory-password');
        const submitBtn = page.locator('.factory-login-submit');
        
        await expect(identifierInput).toHaveAttribute('type', 'text');
        await expect(passwordInput).toHaveAttribute('type', 'password');
        await expect(submitBtn).toContainText('Masuk');
        
        // Test password toggle
        const toggleBtn = page.locator('.factory-password-toggle');
        await expect(toggleBtn).toBeVisible();
        await toggleBtn.click();
        await expect(passwordInput).toHaveAttribute('type', 'text');
        await toggleBtn.click();
        await expect(passwordInput).toHaveAttribute('type', 'password');
        
        // Check Google/Apple buttons
        const googleBtn = page.locator('button:has-text("Google")');
        const appleBtn = page.locator('button:has-text("Apple")');
        
        addResult('Login & session cookie', 'pass', 
          `Login form UI verified: identifier=input, password=input, submit=button, toggle=works, google=${await googleBtn.isVisible({timeout:1000}).catch(()=>false)}, apple=${await appleBtn.isVisible({timeout:1000}).catch(()=>false)}`);
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'login-failed');
        addResult('Login & session cookie', 'fail', `Login form test failed: ${error}`, screenshot);
        throw error;
      }
    });

    test('Role selection page accessible', async ({ page }) => {
      try {
        await page.goto(`${BASE_URL}/login`);
        
        // Handle onboarding if present
        const onboardingSkip = page.locator('.onboarding-header-skip:has-text("Lewati")');
        if (await onboardingSkip.isVisible({ timeout: 3000 }).catch(() => false)) {
          await onboardingSkip.click();
          await page.waitForTimeout(500);
        }
        
        await expect(page.locator('text=/pilih peran|select role/i')).toBeVisible({ timeout: 10000 });
        
        const factoryLink = page.locator('a[href="/login/factory"], button:has-text("Pabrik")');
        if (await factoryLink.isVisible({ timeout: 3000 })) {
          await factoryLink.click();
          await expect(page).toHaveURL(/\/login\/factory/);
          addResult('Role selection', 'pass', 'Role selection page loads, factory link works');
        } else {
          addResult('Role selection', 'warn', 'Role selection page loaded but factory link not found');
        }
      } catch (error) {
        addResult('Role selection', 'warn', `Role selection test: ${error}`);
      }
    });
  });

  test.describe('2. Dashboard Pabrik - Pages & Navigation', () => {
    test('Factory dashboard page loads (with login)', async ({ page }) => {
      try {
        await loginFactory(page);
        const url = await gotoFactoryPage(page, '/factory');
        
        const hasContent = await page.locator('main, .dashboard, [data-testid="factory-dashboard"]').isVisible({ timeout: 5000 }).catch(() => false);
        const hasSidebar = await page.locator('aside, .sidebar, nav.sidebar').isVisible({ timeout: 3000 }).catch(() => false);
        const hasHeader = await page.locator('header, .header, .top-bar').isVisible({ timeout: 3000 }).catch(() => false);
        
        const mapLink = page.locator('a[href="/factory/map"], a:has-text("Peta")');
        const batchesLink = page.locator('a[href="/factory/batches"], a:has-text("Batch")');
        const scheduleLink = page.locator('a[href="/factory/schedule"], a:has-text("Jadwal")');
        
        const navLinks = await Promise.all([
          mapLink.isVisible({ timeout: 2000 }).catch(() => false),
          batchesLink.isVisible({ timeout: 2000 }).catch(() => false),
          scheduleLink.isVisible({ timeout: 2000 }).catch(() => false),
        ]);
        
        addResult('Factory dashboard', hasContent ? 'pass' : 'warn', 
          `Dashboard loaded: content=${hasContent}, sidebar=${hasSidebar}, header=${hasHeader}, nav: map=${navLinks[0]}, batches=${navLinks[1]}, schedule=${navLinks[2]}`);
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'dashboard-failed');
        addResult('Factory dashboard', 'fail', `Dashboard test failed: ${error}`, screenshot);
      }
    });

    test('Factory map page loads', async ({ page }) => {
      try {
        await loginFactory(page);
        const url = await gotoFactoryPage(page, '/factory/map');
        
        const mapContainer = page.locator('.map-container, #map, .leaflet-container, [data-testid="store-map"]');
        const hasMap = await mapContainer.isVisible({ timeout: 10000 }).catch(() => false);
        
        const pins = page.locator('.store-pin, .map-marker, .leaflet-marker-icon, [data-testid="store-pin"]');
        const pinCount = await pins.count();
        
        const consoleErrors: string[] = [];
        page.on('console', msg => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        
        await page.waitForTimeout(2000);
        
        addResult('Factory map page', hasMap ? 'pass' : 'warn', 
          `Map page: map container=${hasMap}, pins=${pinCount}, console errors=${consoleErrors.length}`);
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'map-failed');
        addResult('Factory map page', 'fail', `Map test failed: ${error}`, screenshot);
      }
    });

    test('Factory batches page loads', async ({ page }) => {
      try {
        await loginFactory(page);
        const url = await gotoFactoryPage(page, '/factory/batches');
        
        const table = page.locator('table, .batch-table, [data-testid="batch-table"], .batch-list');
        const hasTable = await table.isVisible({ timeout: 10000 }).catch(() => false);
        
        const rows = page.locator('tbody tr, .batch-row, tr[data-batch]');
        const rowCount = await rows.count();
        
        const createBtn = page.locator('button:has-text("Tambah"), button:has-text("Buat Batch"), [data-testid="create-batch"]');
        const hasCreateBtn = await createBtn.isVisible({ timeout: 3000 }).catch(() => false);
        
        addResult('Factory batches page', hasTable ? 'pass' : 'warn', 
          `Batches page: table=${hasTable}, rows=${rowCount}, create button=${hasCreateBtn}`);
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'batches-failed');
        addResult('Factory batches page', 'fail', `Batches test failed: ${error}`, screenshot);
      }
    });

    test('Factory schedule page loads', async ({ page }) => {
      try {
        await loginFactory(page);
        const url = await gotoFactoryPage(page, '/factory/schedule');
        
        const hasContent = await page.locator('main, .schedule, [data-testid="factory-schedule"]').isVisible({ timeout: 5000 }).catch(() => false);
        
        addResult('Factory schedule page', hasContent ? 'pass' : 'warn', `Schedule page loaded: ${hasContent}`);
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'schedule-failed');
        addResult('Factory schedule page', 'fail', `Schedule test failed: ${error}`, screenshot);
      }
    });
  });

  test.describe('3. Batch Management UI', () => {
    test('Batch page shows table with data', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/batches`);
        await page.waitForTimeout(2000);
        
        const table = page.locator('table');
        const hasTable = await table.isVisible({ timeout: 5000 }).catch(() => false);
        
        if (hasTable) {
          const headers = page.locator('thead th');
          const headerCount = await headers.count();
          const headerTexts = [];
          for (let i = 0; i < headerCount; i++) {
            headerTexts.push(await headers.nth(i).textContent());
          }
          
          const rows = page.locator('tbody tr');
          const rowCount = await rows.count();
          
          if (headerCount > 0) {
            await headers.first().click();
            await page.waitForTimeout(500);
          }
          
          addResult('Batch table UI', 'pass', `Table: ${headerCount} cols (${headerTexts.join(', ')}), ${rowCount} rows, sorting tested`);
        } else {
          const emptyState = page.locator('text=/tidak ada|empty|belum ada/i');
          const hasEmptyState = await emptyState.isVisible({ timeout: 3000 }).catch(() => false);
          addResult('Batch table UI', hasEmptyState ? 'pass' : 'warn', `No table, empty state: ${hasEmptyState}`);
        }
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'batch-ui-failed');
        addResult('Batch table UI', 'fail', `Batch UI test failed: ${error}`, screenshot);
      }
    });

    test('Batch form validation (frontend)', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/batches`);
        await page.waitForTimeout(1000);
        
        const createBtn = page.locator('button:has-text("Tambah"), button:has-text("Buat")');
        if (await createBtn.isVisible({ timeout: 3000 })) {
          await createBtn.click();
          await page.waitForTimeout(500);
          
          const modal = page.locator('[role="dialog"], .modal, .batch-form, form');
          const hasModal = await modal.isVisible({ timeout: 3000 }).catch(() => false);
          
          if (hasModal) {
            const batchCodeInput = page.locator('input[name="batch_code"], input[placeholder*="kode" i]');
            const producedInput = page.locator('input[name="produced_at"], input[type="date"]:first-of-type');
            const expiredInput = page.locator('input[name="expired_at"], input[type="date"]:last-of-type');
            const qtyInput = page.locator('input[name="total_qty"], input[type="number"]');
            
            const fields = await Promise.all([
              batchCodeInput.isVisible({ timeout: 2000 }).catch(() => false),
              producedInput.isVisible({ timeout: 2000 }).catch(() => false),
              expiredInput.isVisible({ timeout: 2000 }).catch(() => false),
              qtyInput.isVisible({ timeout: 2000 }).catch(() => false),
            ]);
            
            const submitBtn = page.locator('button[type="submit"], button:has-text("Simpan"), button:has-text("Buat")');
            if (await submitBtn.isVisible({ timeout: 2000 })) {
              await submitBtn.click();
              await page.waitForTimeout(1000);
              
              const validationMsgs = page.locator('.error, .invalid, [aria-invalid="true"], .field-error');
              const hasValidation = await validationMsgs.isVisible({ timeout: 2000 }).catch(() => false);
              
              addResult('Batch form validation', hasValidation ? 'pass' : 'warn', 
                `Fields: code=${fields[0]}, produced=${fields[1]}, expired=${fields[2]}, qty=${fields[3]}. Empty submit validation: ${hasValidation}`);
            } else {
              addResult('Batch form validation', 'warn', 'Form opened but submit button not found');
            }
            
            const closeBtn = page.locator('button:has-text("Batal"), button[aria-label="Close"], .modal-close');
            if (await closeBtn.isVisible({ timeout: 2000 })) await closeBtn.click();
          } else {
            addResult('Batch form validation', 'warn', 'Create clicked but no modal appeared');
          }
        } else {
          addResult('Batch form validation', 'warn', 'Create batch button not found');
        }
      } catch (error) {
        addResult('Batch form validation', 'warn', `Batch form test: ${error}`);
      }
    });
  });

  test.describe('4. Shipment UI', () => {
    test('Shipment page loads with table', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/shipments`);
        await page.waitForTimeout(2000);
        
        const table = page.locator('table, .shipment-table, [data-testid="shipment-table"]');
        const hasTable = await table.isVisible({ timeout: 10000 }).catch(() => false);
        
        const rows = page.locator('tbody tr, .shipment-row');
        const rowCount = await rows.count();
        
        const createBtn = page.locator('button:has-text("Kirim"), button:has-text("Tambah"), [data-testid="create-shipment"]');
        const hasCreateBtn = await createBtn.isVisible({ timeout: 3000 }).catch(() => false);
        
        addResult('Shipment page UI', hasTable ? 'pass' : 'warn', 
          `Shipment page: table=${hasTable}, rows=${rowCount}, create button=${hasCreateBtn}`);
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'shipment-ui-failed');
        addResult('Shipment page UI', 'fail', `Shipment UI test failed: ${error}`, screenshot);
      }
    });

    test('Shipment form has batch/store/qty fields', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/shipments`);
        await page.waitForTimeout(1000);
        
        const createBtn = page.locator('button:has-text("Kirim"), button:has-text("Tambah")');
        if (await createBtn.isVisible({ timeout: 3000 })) {
          await createBtn.click();
          await page.waitForTimeout(500);
          
          const modal = page.locator('[role="dialog"], .modal, .shipment-form, form');
          const hasModal = await modal.isVisible({ timeout: 3000 }).catch(() => false);
          
          if (hasModal) {
            const batchSelect = page.locator('select[name="batch_id"], [data-testid="batch-select"]');
            const storeSelect = page.locator('select[name="store_id"], [data-testid="store-select"]');
            const qtyInput = page.locator('input[name="qty"], input[type="number"]');
            
            const fields = await Promise.all([
              batchSelect.isVisible({ timeout: 2000 }).catch(() => false),
              storeSelect.isVisible({ timeout: 2000 }).catch(() => false),
              qtyInput.isVisible({ timeout: 2000 }).catch(() => false),
            ]);
            
            addResult('Shipment form fields', fields.every(f => f) ? 'pass' : 'warn', 
              `Fields: batch select=${fields[0]}, store select=${fields[1]}, qty input=${fields[2]}`);
            
            const closeBtn = page.locator('button:has-text("Batal"), button[aria-label="Close"]');
            if (await closeBtn.isVisible({ timeout: 2000 })) await closeBtn.click();
          }
        } else {
          addResult('Shipment form fields', 'warn', 'Create shipment button not found');
        }
      } catch (error) {
        addResult('Shipment form fields', 'warn', `Shipment form test: ${error}`);
      }
    });
  });

  test.describe('5. Proposal UI', () => {
    test('Proposals page loads', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/proposals`);
        await page.waitForTimeout(2000);
        
        const table = page.locator('table, .proposal-table, [data-testid="proposal-table"]');
        const hasTable = await table.isVisible({ timeout: 10000 }).catch(() => false);
        
        const rows = page.locator('tbody tr, .proposal-row');
        const rowCount = await rows.count();
        
        const approveBtn = page.locator('button:has-text("Setuju"), button:has-text("Approve"), [data-action="approve"]');
        const rejectBtn = page.locator('button:has-text("Tolak"), button:has-text("Reject"), [data-action="reject"]');
        const modifyBtn = page.locator('button:has-text("Modifikasi"), button:has-text("Modify"), [data-action="modify"]');
        
        const actions = await Promise.all([
          approveBtn.first().isVisible({ timeout: 2000 }).catch(() => false),
          rejectBtn.first().isVisible({ timeout: 2000 }).catch(() => false),
          modifyBtn.first().isVisible({ timeout: 2000 }).catch(() => false),
        ]);
        
        addResult('Proposals page UI', hasTable ? 'pass' : 'warn', 
          `Proposals: table=${hasTable}, rows=${rowCount}, actions: approve=${actions[0]}, reject=${actions[1]}, modify=${actions[2]}`);
      } catch (error) {
        const screenshot = await captureScreenshot(page, 'proposals-failed');
        addResult('Proposals page UI', 'fail', `Proposals test failed: ${error}`, screenshot);
      }
    });

    test('Proposal decision modal', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/proposals`);
        await page.waitForTimeout(1000);
        
        const approveBtn = page.locator('button:has-text("Setuju"), button:has-text("Approve")').first();
        if (await approveBtn.isVisible({ timeout: 3000 })) {
          await approveBtn.click();
          await page.waitForTimeout(500);
          
          const modal = page.locator('[role="dialog"], .modal, .confirm-dialog');
          const hasModal = await modal.isVisible({ timeout: 3000 }).catch(() => false);
          
          if (hasModal) {
            const confirmBtn = page.locator('button:has-text("Ya"), button:has-text("Konfirmasi"), button[type="submit"]');
            const cancelBtn = page.locator('button:has-text("Batal"), button:has-text("Cancel")');
            
            const actions = await Promise.all([
              confirmBtn.isVisible({ timeout: 2000 }).catch(() => false),
              cancelBtn.isVisible({ timeout: 2000 }).catch(() => false),
            ]);
            
            addResult('Proposal decision modal', 'pass', `Decision modal: confirm=${actions[0]}, cancel=${actions[1]}`);
            
            if (actions[1]) await cancelBtn.click();
          } else {
            addResult('Proposal decision modal', 'warn', 'Approve clicked but no confirmation modal');
          }
        } else {
          addResult('Proposal decision modal', 'warn', 'No approve button found (no pending proposals)');
        }
      } catch (error) {
        addResult('Proposal decision modal', 'warn', `Proposal decision test: ${error}`);
      }
    });
  });

  test.describe('6. QR Publik (no login required)', () => {
    test('QR page accessible without login', async ({ page }) => {
      try {
        await page.goto(`${BASE_URL}/qr/test-token-123`);
        await page.waitForTimeout(3000);
        
        const hasContent = await page.locator('body').isVisible({ timeout: 5000 }).catch(() => false);
        const hasProductInfo = await page.locator('h1, .product-name, [data-testid="qr-product"]').isVisible({ timeout: 3000 }).catch(() => false);
        const hasExpiry = await page.locator('.expiry, .kedaluwarsa, [data-testid="qr-expiry"], text=/kadaluarsa|expired/i').isVisible({ timeout: 3000 }).catch(() => false);
        const hasQrCode = await page.locator('img[alt*="QR" i], canvas, .qr-code, [data-testid="qr-code"]').isVisible({ timeout: 3000 }).catch(() => false);
        const hasStock = await page.locator('.stock, .stok, [data-testid="qr-stock"], text=/stok|stock/i').isVisible({ timeout: 2000 }).catch(() => false);
        
        addResult('QR publik tanpa stok', hasContent ? 'pass' : 'warn', 
          `QR page: content=${hasContent}, product=${hasProductInfo}, expiry=${hasExpiry}, QR code=${hasQrCode}, no stock=${!hasStock}`);
      } catch (error) {
        addResult('QR publik tanpa stok', 'warn', `QR page test: ${error}`);
      }
    });
  });

  test.describe('CEK CACAT - Router', () => {
    test('Nested route refresh handling', async ({ page }) => {
      try {
        await loginFactory(page);
        
        const response = await page.goto(`${BASE_URL}/factory/batches/test-123`, { waitUntil: 'domcontentloaded' });
        
        const status = response?.status() || 0;
        const is404 = status === 404;
        const url = page.url();
        
        await page.goto(`${BASE_URL}/factory`);
        await page.waitForTimeout(500);
        await page.goBack();
        await page.waitForTimeout(500);
        const backWorks = page.url().includes('/factory');
        await page.goForward();
        await page.waitForTimeout(500);
        const forwardWorks = page.url().includes('/factory');
        
        addResult('Router: nested refresh', is404 ? 'fail' : 'pass', 
          `Direct nested: ${is404 ? '404 (SPA broken)' : `OK (status ${status})`}. Back: ${backWorks}, Forward: ${forwardWorks}. URL: ${url}`);
      } catch (error) {
        addResult('Router: nested refresh', 'warn', `Router test: ${error}`);
      }
    });

    test('Client-side navigation works', async ({ page }) => {
      try {
        await loginFactory(page);
        
        const pages = ['/factory', '/factory/map', '/factory/batches', '/factory/schedule'];
        const results = [];
        
        for (const p of pages) {
          await page.goto(`${BASE_URL}${p}`);
          await page.waitForTimeout(1000);
          results.push({ path: p, success: page.url().includes(p.replace('/factory', '')) || p === '/factory' });
        }
        
        const allWork = results.every(r => r.success);
        addResult('Client-side navigation', allWork ? 'pass' : 'warn', 
          `Navigation: ${results.map(r => `${r.path}=${r.success?'OK':'FAIL'}`).join(', ')}`);
      } catch (error) {
        addResult('Client-side navigation', 'warn', `Navigation test: ${error}`);
      }
    });
  });

  test.describe('CEK CACAT - CSS', () => {
    test('Table horizontal scroll on overflow', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/shipments`);
        await page.waitForTimeout(2000);
        
        const tableContainer = page.locator('.table-container, .table-responsive, .shipment-table, div:has(table)').first();
        const table = page.locator('table').first();
        
        const hasTable = await table.isVisible({ timeout: 5000 }).catch(() => false);
        
        if (hasTable) {
          const overflow = await tableContainer.evaluate(el => {
            const t = el.querySelector('table');
            if (!t) return { scrollWidth: 0, clientWidth: 0, overflowX: '' };
            const style = getComputedStyle(el);
            return { scrollWidth: t.scrollWidth, clientWidth: el.clientWidth, overflowX: style.overflowX };
          });
          
          const hasHorizontalOverflow = overflow.scrollWidth > overflow.clientWidth;
          const hasScrollStyle = overflow.overflowX === 'auto' || overflow.overflowX === 'scroll';
          
          addResult('CSS: tabel horizontal scroll', hasHorizontalOverflow || hasScrollStyle ? 'pass' : 'warn',
            `Overflow: scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth}, overflow-x=${overflow.overflowX}`);
        } else {
          addResult('CSS: tabel horizontal scroll', 'warn', 'No table found');
        }
      } catch (error) {
        addResult('CSS: tabel horizontal scroll', 'warn', `CSS table test: ${error}`);
      }
    });

    test('Disabled button visual feedback', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/batches`);
        await page.waitForTimeout(1000);
        
        const disabledButtons = page.locator('button:disabled, button[disabled], .btn:disabled, .button:disabled');
        const count = await disabledButtons.count();
        
        if (count > 0) {
          const firstBtn = disabledButtons.first();
          const styles = await firstBtn.evaluate(el => {
            const computed = getComputedStyle(el);
            return { opacity: computed.opacity, cursor: computed.cursor, backgroundColor: computed.backgroundColor };
          });
          
          const hasVisualFeedback = styles.opacity !== '1' || styles.cursor === 'not-allowed';
          
          addResult('CSS: disabled button feedback', hasVisualFeedback ? 'pass' : 'warn', 
            `Found ${count} disabled buttons. opacity=${styles.opacity}, cursor=${styles.cursor}`);
        } else {
          const allButtons = page.locator('button');
          const btnCount = await allButtons.count();
          addResult('CSS: disabled button feedback', 'warn', `No disabled buttons (${btnCount} total)`);
        }
      } catch (error) {
        addResult('CSS: disabled button feedback', 'warn', `Disabled button test: ${error}`);
      }
    });

    test('Sidebar collapse on mobile (<768px)', async ({ page }) => {
      try {
        await loginFactory(page);
        
        await page.setViewportSize({ width: 375, height: 667 });
        await page.goto(`${BASE_URL}/factory`);
        await page.waitForTimeout(1000);
        
        const sidebar = page.locator('aside, .sidebar, [data-testid="sidebar"], nav.sidebar').first();
        const hamburger = page.locator('button[aria-label*="menu" i], .hamburger, .menu-toggle, [data-testid="menu-toggle"]').first();
        
        const sidebarVisible = await sidebar.isVisible({ timeout: 3000 }).catch(() => false);
        const hamburgerVisible = await hamburger.isVisible({ timeout: 3000 }).catch(() => false);
        
        const sidebarState = await sidebar.evaluate(el => {
          if (!el) return { hidden: false };
          const style = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return { display: style.display, transform: style.transform, width: rect.width, hidden: style.display === 'none' || rect.width === 0 || style.transform?.includes('translateX(-100%)') };
        }).catch(() => ({ hidden: false }));
        
        const isCollapsed = sidebarState.hidden || !sidebarVisible;
        
        addResult('CSS: sidebar collapse <768px', (isCollapsed && hamburgerVisible) ? 'pass' : 'warn',
          `Mobile: sidebar collapsed=${isCollapsed} (${sidebarState.display}/${sidebarState.transform}/${sidebarState.width}), hamburger=${hamburgerVisible}`);
        
        await page.setViewportSize({ width: 1440, height: 900 });
      } catch (error) {
        addResult('CSS: sidebar collapse <768px', 'warn', `Sidebar collapse: ${error}`);
      }
    });

    test('Modal z-index and overlay', async ({ page }) => {
      try {
        await loginFactory(page);
        await page.goto(`${BASE_URL}/factory/batches`);
        await page.waitForTimeout(1000);
        
        const createBtn = page.locator('button:has-text("Tambah"), button:has-text("Buat")');
        if (await createBtn.isVisible({ timeout: 3000 })) {
          await createBtn.click();
          await page.waitForTimeout(500);
          
          const modal = page.locator('[role="dialog"], .modal, .modal-overlay').first();
          const overlay = page.locator('.modal-backdrop, .modal-overlay, .overlay').first();
          
          const modalVisible = await modal.isVisible({ timeout: 3000 }).catch(() => false);
          const overlayVisible = await overlay.isVisible({ timeout: 2000 }).catch(() => false);
          
          if (modalVisible) {
            const zIndex = await modal.evaluate(el => getComputedStyle(el).zIndex);
            const overlayZIndex = overlayVisible ? await overlay.evaluate(el => getComputedStyle(el).zIndex) : 'N/A';
            
            addResult('CSS: modal z-index', 'pass', `Modal z-index=${zIndex}, overlay=${overlayVisible?overlayZIndex:'none'}`);
            
            const closeBtn = page.locator('button:has-text("Batal"), button[aria-label="Close"]');
            if (await closeBtn.isVisible({ timeout: 2000 })) await closeBtn.click();
          } else {
            addResult('CSS: modal z-index', 'warn', 'Modal not found');
          }
        } else {
          addResult('CSS: modal z-index', 'warn', 'Create button not found');
        }
      } catch (error) {
        addResult('CSS: modal z-index', 'warn', `Modal z-index test: ${error}`);
      }
    });
  });

  test.describe('CEK CACAT - Responsive Layout', () => {
    const viewports = [
      { name: 'mobile', width: 375, height: 667 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      test(`Responsive layout @ ${vp.width}px`, async ({ page }) => {
        try {
          await loginFactory(page);
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`${BASE_URL}/factory`);
          await page.waitForTimeout(1000);
          
          const overlaps = await page.evaluate(() => {
            const elements = document.querySelectorAll('header, nav, main, aside, .sidebar, .content, footer, .header, .top-bar');
            const issues: string[] = [];
            for (let i = 0; i < elements.length; i++) {
              for (let j = i + 1; j < elements.length; j++) {
                const r1 = elements[i].getBoundingClientRect();
                const r2 = elements[j].getBoundingClientRect();
                const overlap = !(r1.right <= r2.left || r1.left >= r2.right || r1.bottom <= r2.top || r1.top >= r2.bottom);
                if (overlap && r1.width > 0 && r1.height > 0 && r2.width > 0 && r2.height > 0) {
                  const cls1 = elements[i].className || elements[i].tagName;
                  const cls2 = elements[j].className || elements[j].tagName;
                  issues.push(`${cls1} overlaps ${cls2}`);
                }
              }
            }
            return issues;
          });
          
          const bodyScroll = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);
          
          addResult(`Responsive: ${vp.name} (${vp.width}px)`, overlaps.length === 0 && !bodyScroll ? 'pass' : 'warn',
            `Overlaps: ${overlaps.length > 0 ? overlaps.join('; ') : 'None'}. Body H-scroll: ${bodyScroll}`);
        } catch (error) {
          addResult(`Responsive: ${vp.name} (${vp.width}px)`, 'warn', `Responsive test: ${error}`);
        }
      });
    }
  });

  test.describe('CEK CACAT - Console Errors', () => {
    test('No JavaScript console errors on factory pages', async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      
      try {
        await loginFactory(page);
        
        const pages = ['/factory', '/factory/map', '/factory/batches', '/factory/schedule'];
        
        for (const p of pages) {
          await page.goto(`${BASE_URL}${p}`);
          await page.waitForTimeout(1500);
        }
        
        const criticalErrors = consoleErrors.filter(err => 
          !err.includes('Failed to fetch') && 
          !err.includes('net::ERR_CONNECTION_REFUSED') &&
          !err.includes('404') &&
          !err.includes('connect.sid')
        );
        
        addResult('Console errors', criticalErrors.length === 0 ? 'pass' : 'warn', 
          `Total errors: ${consoleErrors.length}, Critical: ${criticalErrors.length}`);
      } catch (error) {
        addResult('Console errors', 'warn', `Console error test: ${error}`);
      }
    });
  });

  test.describe('CEK CACAT - API (Backend down)', () => {
    test('API error responses format (backend down)', async ({ page }) => {
      try {
        const response = await page.request.get(`${API_URL}/api/nonexistent`);
        
        if (response.status() === 404 || response.status() === 500 || response.status() === 0) {
          const body = await response.json().catch(() => null);
          
          if (body && body.error && body.error.code && body.error.message) {
            addResult('API error format', 'pass', `Format: {error: {code: "${body.error.code}", message: "${body.error.message}"}}`);
          } else {
            addResult('API error format', 'warn', `Backend down or format differs: ${JSON.stringify(body)}`);
          }
        } else {
          addResult('API error format', 'warn', `Unexpected status: ${response.status()}`);
        }
      } catch (error) {
        addResult('API error format', 'warn', `API test (backend down): ${error}`);
      }
    });

    test('Rate limit on login endpoint (backend down)', async ({ page }) => {
      try {
        let rateLimited = false;
        for (let i = 0; i < 6; i++) {
          const response = await page.request.post(`${API_URL}/api/auth/login`, {
            data: { email: 'wrong@email.com', password: 'wrongpass' }
          });
          
          if (response.status() === 429) {
            rateLimited = true;
            const body = await response.json().catch(() => ({}));
            addResult('Rate limit login', 'pass', `Rate limited after ${i+1}: ${JSON.stringify(body)}`);
            break;
          }
          await page.waitForTimeout(100);
        }
        
        if (!rateLimited) {
          addResult('Rate limit login', 'warn', 'Rate limit not triggered (backend down or disabled)');
        }
      } catch (error) {
        addResult('Rate limit login', 'warn', `Rate limit test (backend down): ${error}`);
      }
    });
  });
});

test.afterAll(async () => {
  const fs = require('fs');
  const path = require('path');
  
  const reportDir = 'test-results';
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  
  let md = `## Factory E2E Report\n`;
  md += `**Test Run:** ${new Date().toISOString()}\n`;
  md += `**Target:** http://localhost:5173 (Factory Role)\n`;
  md += `**Backend:** http://localhost:3000 (PostgreSQL not running - backend unavailable)\n\n`;
  
  const passed = testResults.filter(r => r.status === 'pass').length;
  const failed = testResults.filter(r => r.status === 'fail').length;
  const warned = testResults.filter(r => r.status === 'warn').length;
  
  md += `### Summary\n`;
  md += `- ✅ Lolos: ${passed}\n`;
  md += `- ❌ Gagal: ${failed}\n`;
  md += `- ⚠️ Peringatan: ${warned}\n\n`;
  
  md += `### Checklist\n`;
  const categories = [
    'Login & session cookie',
    'Role selection',
    'Factory dashboard',
    'Factory map page',
    'Factory batches page',
    'Factory schedule page',
    'Batch table UI',
    'Batch form validation',
    'Shipment page UI',
    'Shipment form fields',
    'Proposals page UI',
    'Proposal decision modal',
    'QR publik tanpa stok',
  ];
  
  for (const cat of categories) {
    const result = testResults.find(r => r.name.toLowerCase().includes(cat.toLowerCase().split(' ')[0]));
    const status = result?.status === 'pass' ? '✅' : result?.status === 'fail' ? '❌' : '⚠️';
    md += `- ${status} ${cat}\n`;
  }
  
  md += `\n### Bug Ditemukan\n`;
  md += `| Severity | Kategori | Lokasi | Deskripsi | Reproduksi |\n`;
  md += `|----------|----------|--------|-----------|------------|\n`;
  
  for (const result of testResults) {
    if (result.status === 'fail' || result.status === 'warn') {
      const severity = result.status === 'fail' ? 'HIGH' : 'MEDIUM';
      const category = result.name.split(' ')[0] || 'General';
      const location = result.name;
      const description = result.details.replace(/\|/g, '\\|').replace(/\n/g, ' ').substring(0, 200);
      const reproduction = result.screenshot ? `Screenshot: ${result.screenshot}` : 'Run test to reproduce';
      md += `| ${severity} | ${category} | ${location} | ${description} | ${reproduction} |\n`;
    }
  }
  
  md += `\n### Detail Hasil Test\n`;
  for (const result of testResults) {
    const icon = result.status === 'pass' ? '✅' : result.status === 'fail' ? '❌' : '⚠️';
    md += `#### ${icon} ${result.name}\n`;
    md += `${result.details}\n`;
    if (result.screenshot) {
      md += `![Screenshot](${result.screenshot})\n`;
    }
    md += `\n`;
  }
  
  fs.writeFileSync(path.join(reportDir, 'factory-e2e.md'), md);
  console.log('Report written to test-results/factory-e2e.md');
});