// Browser tests for the main user journeys.
// Each test registers a brand-new user, so tests never depend on each other.

import { expect, Page, test } from '@playwright/test';

const PASSWORD = 'password123';

async function registerNewUser(page: Page, name = 'E2E Tester') {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  return { email };
}

async function createContact(
  page: Page,
  data: {
    first: string;
    last?: string;
    company?: string;
    phone?: string;
    email?: string;
  },
) {
  await page.getByTestId('new-contact').click();
  await page.getByTestId('firstName').fill(data.first);
  if (data.last) await page.getByTestId('lastName').fill(data.last);
  if (data.company) await page.getByTestId('company').fill(data.company);
  if (data.phone) await page.getByTestId('phone-0').fill(data.phone);
  if (data.email) await page.getByTestId('email-0').fill(data.email);
  await page.getByTestId('save').click();
  await expect(page.getByTestId('contact-name')).toHaveText(
    `${data.first} ${data.last ?? ''}`.trim(),
  );
}

test('logged-out visitors are sent to the login page', async ({ page }) => {
  await page.goto('/contacts');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fcontacts/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('register → add → edit → delete → undo → search → logout', async ({ page }) => {
  await registerNewUser(page);
  await expect(page.getByText('You have no contacts yet.')).toBeVisible();

  // Create
  await createContact(page, {
    first: 'Ravi',
    last: 'Kumar',
    company: 'Acme',
    phone: '+91 98765 43210',
    email: 'ravi@acme.example',
  });
  await expect(page.getByRole('link', { name: '+91 98765 43210' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'ravi@acme.example' })).toBeVisible();

  // Edit
  await page.getByTestId('edit').click();
  // The edit form must show the saved values (regression check: rows once appeared empty).
  await expect(page.getByTestId('phone-0')).toHaveValue('+91 98765 43210');
  await expect(page.getByTestId('email-0')).toHaveValue('ravi@acme.example');
  await page.getByTestId('company').fill('Globex');
  await page.getByTestId('save').click();
  await expect(page.getByText('Globex')).toBeVisible();
  // Editing one field must not lose the others (regression check for the edit form).
  await expect(page.getByRole('link', { name: '+91 98765 43210' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'ravi@acme.example' })).toBeVisible();

  // Second contact, for search
  await page.goto('/contacts');
  await createContact(page, { first: 'Anita', last: 'Desai' });

  // Delete (moves to trash) and undo
  await page.getByTestId('delete').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByTestId('contact-name')).toHaveText('Anita Desai');

  // Search
  await page.goto('/contacts');
  const list = page.getByTestId('contact-list');
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await page.getByTestId('search').fill('globex');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('Ravi Kumar');

  // Logout
  await page.getByTestId('user-menu').click();
  await page.getByTestId('logout').click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/contacts');
  await expect(page).toHaveURL(/\/login/);
});

test('stays logged in after a page reload (refresh cookie)', async ({ page }) => {
  await registerNewUser(page);
  await page.reload();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByRole('heading', { name: 'Contacts' })).toBeVisible();
});

test('the form explains what is wrong', async ({ page }) => {
  await registerNewUser(page);
  await page.getByTestId('new-contact').click();
  await page.getByTestId('phone-0').fill('not a phone');
  await page.getByTestId('save').click();
  await expect(page.getByText('First name is required')).toBeVisible();
  await expect(page.getByText('Only digits, spaces and + - ( )')).toBeVisible();
  await expect(page).toHaveURL(/\/contacts\/new$/);
});

test('wrong password shows an error', async ({ page }) => {
  const { email } = await registerNewUser(page);
  await page.getByTestId('user-menu').click();
  await page.getByTestId('logout').click();

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect');
});

test('favourites and tags', async ({ page }) => {
  await registerNewUser(page);

  // Create a tag
  await page.goto('/tags');
  await page.getByTestId('new-tag-name').fill('Family');
  await page.getByRole('button', { name: 'Add tag' }).click();
  await expect(page.getByRole('link', { name: 'Family' })).toBeVisible();

  // A contact with that tag, marked as favourite
  await page.goto('/contacts/new');
  await page.getByTestId('firstName').fill('Mom');
  await page.getByLabel('Tags').click();
  await page.getByRole('option', { name: 'Family' }).click();
  await page.keyboard.press('Escape');
  await page.getByText('Add to favourites').click();
  await page.getByTestId('save').click();
  await expect(page.getByTestId('contact-name')).toHaveText('Mom');

  await page.goto('/contacts');
  await createContact(page, { first: 'Someone', last: 'Else' });

  // Favourites filter
  await page.goto('/contacts?favorite=true');
  const list = page.getByTestId('contact-list');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('Mom');

  // Tag link on the Tags page filters the list
  await page.goto('/tags');
  await expect(page.getByText('1 contact', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Family' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(1);
});
