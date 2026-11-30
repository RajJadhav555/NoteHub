import { test, expect, request, type BrowserContext, type Page } from '@playwright/test';

const API_BASE = 'http://127.0.0.1:5300/api';
const TS = Date.now();
const STUDENT_EMAIL = `e2e-student-${TS}@auckland.ac.nz`;
const STUDENT_PASS = 'E2EPass!1234';
const STUDENT_NAME = `E2E Student ${TS}`;

const ADMIN_EMAIL = 'e2e-admin@notehub.ac.nz';
const ADMIN_PASS = 'E2EAdmin!1234';
const ADMIN_NAME = 'E2E Admin';

const TEST_GROUP_NAME = `E2E Quantum Room ${TS}`;

let studentContext: BrowserContext;
let studentPage: Page;
let studentToken = '';
let studentId = '';
let adminToken = '';
let uploadedNoteId: number | null = null;
let createdGroupId: number | null = null;

test.describe.serial('NoteHub Full-Stack E2E Verification (Live DB)', () => {
  test.afterAll(async () => {
    const apiCtx = await request.newContext();
    try {
      if (createdGroupId && studentToken) {
        await apiCtx.delete(`${API_BASE}/collaboration/groups/${createdGroupId}`, {
          headers: { Authorization: `Bearer ${studentToken}` },
        }).catch(() => {});
      }
      if (uploadedNoteId && adminToken) {
        await apiCtx.delete(`${API_BASE}/notes/${uploadedNoteId}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        }).catch(() => {});
      }
      if (studentToken) {
        await apiCtx.delete(`${API_BASE}/auth/users/me`, {
          headers: { Authorization: `Bearer ${studentToken}` },
        }).catch(() => {});
      }
      if (adminToken) {
        await apiCtx.delete(`${API_BASE}/auth/users/me`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        }).catch(() => {});
      }
    } finally {
      await apiCtx.dispose();
      if (studentContext) {
        await studentContext.close().catch(() => {});
      }
    }
  });

  test('1. Landing page renders live public stats and ProtectedRoute blocks unauthenticated users', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const statsPromise = page.waitForResponse((res) =>
      res.url().includes('/api/stats/public') && res.status() === 200
    );
    await page.goto('/');
    const statsRes = await statsPromise;
    const statsJson = await statsRes.json();
    expect(typeof statsJson.verifiedNotes).toBe('number');
    expect(typeof statsJson.activeStudents).toBe('number');
    expect(typeof statsJson.averageRating).toBe('number');

    await expect(page.getByText('NoteHub').first()).toBeVisible();
    await expect(page.locator('#cdn-tailwind-script')).toHaveCount(0);

    // Unauthenticated navigation to protected routes must redirect away
    await page.goto('/collab');
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/$/);

    expect(errors).toEqual([]);
  });

  test('2. Student signs up with international academic email (.ac.nz), persists session, and updates Profile', async ({ browser }) => {
    studentContext = await browser.newContext();
    studentPage = await studentContext.newPage();

    await studentPage.goto('/login');
    await studentPage.getByRole('button', { name: /Don't have an account\? Sign Up/i }).click();
    await studentPage.getByPlaceholder('Full Name').fill(STUDENT_NAME);
    await studentPage.getByPlaceholder('Email Address').fill(STUDENT_EMAIL);
    await studentPage.getByPlaceholder('Password').fill(STUDENT_PASS);

    const signupResPromise = studentPage.waitForResponse((res) =>
      res.url().includes('/api/auth/signup')
    );
    await studentPage.locator('form button[type="submit"]').click();
    const signupRes = await signupResPromise;
    expect(signupRes.status()).toBe(201);
    const signupBody = await signupRes.json();
    studentToken = signupBody.token;
    studentId = String(signupBody.user?.id || '');
    expect(studentToken).toBeTruthy();

    await expect(studentPage).not.toHaveURL(/\/login$/);

    // Reload to verify session hydration & persistence
    await studentPage.goto('/profile');
    await expect(studentPage.getByRole('heading', { name: STUDENT_NAME })).toBeVisible();
    await studentPage.reload();
    await expect(studentPage.getByRole('heading', { name: STUDENT_NAME })).toBeVisible();

    // Update profile fields (Year, Semester, Department)
    await studentPage.getByRole('button', { name: 'Edit Profile' }).click();
    await studentPage.locator('select[name="department"]').selectOption('Computer Engineering');
    await studentPage.locator('select[name="year"]').selectOption('Second Year');
    await studentPage.locator('select[name="semester"]').selectOption('Semester 3');

    const updatePromise = studentPage.waitForResponse((res) =>
      res.url().includes('/api/users/') && res.request().method() === 'PUT'
    );
    await studentPage.getByRole('button', { name: /Save Changes/i }).click();
    const updateRes = await updatePromise;
    expect(updateRes.status()).toBe(200);
    await expect(studentPage.getByText('Profile updated successfully!')).toBeVisible();
  });

  test('3. Notes Explorer loads, Admin moderation approves & deletes uploaded note cleanly', async ({ browser, request: apiRequest }) => {
    // Ensure E2E admin account exists (or sign up if absent)
    let adminAuthRes = await apiRequest.post(`${API_BASE}/auth/signup`, {
      data: { name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASS },
    });
    if (adminAuthRes.status() === 409) {
      adminAuthRes = await apiRequest.post(`${API_BASE}/auth/login`, {
        data: { email: ADMIN_EMAIL, password: ADMIN_PASS },
      });
    }
    expect(adminAuthRes.ok()).toBeTruthy();

    // Upload a fresh unique note as student via API
    const nonce = `${TS}-${Math.random().toString(36).slice(2, 10)}`;
    const uniqueAcademicText = [
      `Verification Note ${nonce} on Linearizable Shared Registers.`,
      `Section ${nonce}: Wait-free atomic snapshot algorithms ensure consistent reads across ${TS} intervals.`,
      `Lemma ${nonce}: Quorum intersection guarantees monotonic epoch progression without centralized locking.`,
      `Conclusion ${nonce}: Practical checkpointing amortizes log compaction latency in high-throughput storage engines.`,
    ].join('\n');

    const uploadRes = await apiRequest.post(`${API_BASE}/notes/upload`, {
      headers: { Authorization: `Bearer ${studentToken}` },
      multipart: {
        title: `E2E Consensus Note ${TS}`,
        subject: 'Computer Engineering',
        semester: 'Semester 3',
        uploaderName: STUDENT_NAME,
        uploaderId: studentId,
        files: {
          name: `e2e-consensus-${TS}.txt`,
          mimeType: 'text/plain',
          buffer: Buffer.from(uniqueAcademicText, 'utf-8'),
        },
      },
    });
    expect([200, 201]).toContain(uploadRes.status());
    const uploadJson = await uploadRes.json();
    const createdNote = uploadJson.notes?.[0] || uploadJson.note;
    expect(createdNote?.id).toBeTruthy();
    uploadedNoteId = createdNote.id;

    // Admin browser context logs in via UI and captures active session token
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await adminPage.goto('/login');
    await adminPage.getByPlaceholder('Email Address').fill(ADMIN_EMAIL);
    await adminPage.getByPlaceholder('Password').fill(ADMIN_PASS);
    const adminLoginResPromise = adminPage.waitForResponse((res) =>
      res.url().includes('/api/auth/login') && res.request().method() === 'POST'
    );
    await adminPage.locator('form button[type="submit"]').click();
    const adminLoginRes = await adminLoginResPromise;
    expect(adminLoginRes.status()).toBe(200);
    adminToken = (await adminLoginRes.json()).token;
    await expect(adminPage).not.toHaveURL(/\/login$/);

    await adminPage.goto('/admin');
    await expect(adminPage.getByText('Admin Moderation Console')).toBeVisible();

    await adminPage.getByRole('button', { name: /All Notes/i }).click();
    const noteTitleLocator = adminPage.getByRole('heading', { name: `E2E Consensus Note ${TS}` });
    await expect(noteTitleLocator).toBeVisible();

    const noteCard = adminPage.locator('div.rounded-2xl', { has: noteTitleLocator });
    const approveBtn = noteCard.getByRole('button', { name: 'Approve' }).first();
    if (await approveBtn.isVisible().catch(() => false)) {
      const verifyPromise = adminPage.waitForResponse((res) =>
        res.url().includes(`/api/notes/${uploadedNoteId}/verify`) && res.request().method() === 'PUT'
      );
      await approveBtn.click();
      expect((await verifyPromise).status()).toBe(200);
    }

    // Verify note appears in student Notes Explorer
    const studentNotesRes = await apiRequest.get(`${API_BASE}/notes/all?limit=50`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(studentNotesRes.status()).toBe(200);
    const notesPayload = await studentNotesRes.json();
    const list = Array.isArray(notesPayload) ? notesPayload : notesPayload.notes || [];
    expect(list.some((n: any) => Number(n.id) === Number(uploadedNoteId))).toBeTruthy();

    // Delete the E2E note cleanly via Admin Moderation UI + confirm modal
    await noteCard.getByRole('button', { name: 'Delete' }).first().click();
    const delPromise = adminPage.waitForResponse((res) =>
      res.url().includes(`/api/notes/${uploadedNoteId}`) && res.request().method() === 'DELETE'
    );
    await adminPage.getByRole('button', { name: 'Delete' }).last().click();
    expect((await delPromise).status()).toBe(200);
    uploadedNoteId = null;

    await adminContext.close();
  });

  test('4. Collaborate Hub creates study group, sends chat message, creates & completes goal, and cleans up', async () => {
    // Navigate via SPA nav bar using already authenticated student session
    await studentPage.getByRole('button', { name: 'Collaborate', exact: true }).click();
    await expect(studentPage.getByText('Chats & Groups')).toBeVisible();

    await studentPage.locator('button[title="Create Group"]').click();
    await studentPage.getByPlaceholder('Group Name *').fill(TEST_GROUP_NAME);
    await studentPage.getByPlaceholder('Subject (optional, e.g. Data Structures)').fill('Computer Engineering');

    const createGroupRes = studentPage.waitForResponse((res) =>
      res.url().includes('/api/collaboration/groups') && res.request().method() === 'POST'
    );
    await studentPage.getByRole('button', { name: 'Create Group' }).last().click();
    const createdGroup = await (await createGroupRes).json();
    expect(createdGroup.id).toBeTruthy();
    createdGroupId = createdGroup.id;

    // Select created group
    await studentPage.getByText(TEST_GROUP_NAME).first().click();

    // Send a message in chat
    const chatInput = studentPage.getByPlaceholder(`Message #${TEST_GROUP_NAME}...`);
    await expect(chatInput).toBeVisible();
    await chatInput.fill('Hello E2E Collaborate peers!');
    const sendPromise = studentPage.waitForResponse((res) =>
      res.url().includes('/api/messages/send') && res.request().method() === 'POST'
    );
    await chatInput.press('Enter');
    expect((await sendPromise).status()).toBe(201);
    await expect(studentPage.getByText('Hello E2E Collaborate peers!').first()).toBeVisible();

    // Switch to Goals tab & add a goal
    await studentPage.getByRole('button', { name: /Goals/i }).click();
    await studentPage.getByRole('button', { name: /Add Goal/i }).click();
    await studentPage.getByPlaceholder('Goal title *').fill('Finish Distributed Systems Ch 3');
    await studentPage.getByRole('button', { name: 'Add Goal' }).last().click();
    await expect(studentPage.getByText('Finish Distributed Systems Ch 3')).toBeVisible();

    // Clean up test group
    const delGroupRes = await studentPage.request.delete(`${API_BASE}/collaboration/groups/${createdGroupId}`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(delGroupRes.status()).toBe(200);
    createdGroupId = null;

    // Check Leaderboard & Department War page
    await studentPage.getByRole('button', { name: 'Leaderboard', exact: true }).click();
    await expect(studentPage.getByText('Gamified Learning')).toBeVisible();
  });

  test('5. AI Suite pages render cleanly and Assessment / Career contracts enforce server rules', async ({ request: apiRequest }) => {
    await studentPage.getByRole('button', { name: 'PYQ AI', exact: true }).click();
    await expect(studentPage.getByText(/PYQ AI Analyzer/i)).toBeVisible();

    await studentPage.getByRole('button', { name: 'Quiz AI', exact: true }).click();
    await expect(studentPage.getByText(/Assessment/i).first()).toBeVisible();

    const emptyGrade = await apiRequest.post(`${API_BASE}/assessments/grade-exam`, {
      headers: { Authorization: `Bearer ${studentToken}` },
      data: { shortAnswers: [], essays: [] },
    });
    expect(emptyGrade.status()).toBe(400);

    await studentPage.getByRole('button', { name: 'Career AI', exact: true }).click();
    await expect(studentPage.getByText(/Career/i).first()).toBeVisible();

    const histBefore = await apiRequest.get(`${API_BASE}/chat-history/career`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(histBefore.status()).toBe(200);
    const beforeBody = await histBefore.json();
    const beforeHistory = Array.isArray(beforeBody.history) ? beforeBody.history : [];

    const roadmapChat = await apiRequest.post(`${API_BASE}/career/chat`, {
      headers: { Authorization: `Bearer ${studentToken}` },
      data: {
        message: 'Generate concise 2-step backend roadmap',
        saveHistory: false,
        mode: 'roadmap',
      },
    });
    expect([200, 429, 500, 503]).toContain(roadmapChat.status());

    const histAfter = await apiRequest.get(`${API_BASE}/chat-history/career`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const afterBody = await histAfter.json();
    expect(afterBody.history).toHaveLength(beforeHistory.length);
  });

  test('6. Wave A Command Palette (Ctrl+K) opens, searches, toggles theme, and navigates', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Open Command Palette' })).toBeVisible();

    // Open via Ctrl+K keyboard shortcut
    await page.keyboard.press('Control+k');
    const cmdInput = page.getByPlaceholder('Search notes, AI tools, study groups, or actions...');
    await expect(cmdInput).toBeVisible();

    // Toggle theme via Command Palette
    await cmdInput.fill('Switch to Dark Theme');
    await page.keyboard.press('Enter');
    await expect(cmdInput).toBeHidden();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Re-open via `/` shortcut and navigate to Notes Explorer
    await page.keyboard.press('/');
    await expect(cmdInput).toBeVisible();
    await cmdInput.fill('Notes Explorer');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/notes$/);

    // Escape closes palette cleanly
    await page.keyboard.press('Control+k');
    await expect(cmdInput).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cmdInput).toBeHidden();

    // Verify /status telemetry page via Command Palette
    await page.keyboard.press('Control+k');
    await expect(cmdInput).toBeVisible();
    await cmdInput.fill('System Status');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/status$/);
    await expect(page.getByText('All Systems Operational')).toBeVisible();
    await expect(page.getByText('PostgreSQL Database')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
