# 07: The Frontend (Angular 22)

## Components: the building blocks
Every screen piece is a **component** = TypeScript class (behaviour) + HTML template (looks) + SCSS (style).
```ts
@Component({
  selector: 'app-avatar',          // used in HTML as <app-avatar>
  imports: [...],                  // other components/modules this one uses
  templateUrl: './login-page.html',
})
export class LoginPage { ... }
```
All components are **standalone**: no `NgModule` files like the old app's `app.module.ts`.

Folders (`frontend/src/app/`):
- `core/`: app-wide services: auth, interceptor, guards, theme, data models
- `layout/shell.*`: the toolbar + side menu around every logged-in page
- `shared/`: small reusable pieces: avatar, confirm dialog, notifications
- `features/`: the pages: `auth/`, `contacts/`, `tags/`, `settings/`

## Signals: values the screen reacts to
A **signal** holds a value; when it changes, every place that uses it updates automatically.
```ts
protected readonly loading = signal(false);   // create
this.loading.set(true);                        // change
@if (loading()) { <mat-progress-bar /> }       // read (note the () )
```
- `computed(() => …)`: a value calculated from other signals, recalculated automatically.
  Example: `isLoggedIn = computed(() => this.currentUser() !== null)` in `auth.service.ts`.
- `effect(() => …)`: run code when signals change. Example: `theme.service.ts` applies dark mode and saves it.

**The contact list in signals** (`contact-list-page.ts`):
```
searchText ─(wait 250ms)─► debouncedSearch ─┐
favorite (URL) ─────────────────────────────┤
tag (URL) ──────────────────────────────────┼─► query (computed) ─► HTTP request ─► result ─► screen
sort, page, pageSize ───────────────────────┘
```
Change any input, and the list reloads by itself. The old app had no search at all.

Angular 22 is **zoneless**: it updates the screen based on signals and events, without the old `zone.js` library.

## Routing: which page for which URL
`app.routes.ts` maps URLs to pages. Every page is **lazy-loaded**:
```ts
{ path: 'contacts/:id', loadComponent: () => import('./features/contacts/contact-detail-page')... }
```
Its code downloads only when first visited, so the first load is small (about 90 kB over the network).
`withComponentInputBinding()` hands URL parts to the component as inputs: `readonly id = input.required<string>()`.
The `Shell` route has `canActivate: [authGuard]`, so everything inside requires login.

## Services: shared logic + API calls
- `ContactsService`: all `/contacts` HTTP calls. Pages never write URLs themselves.
- `TagsService`: tag calls + a shared `tags` signal so every page shows the same tags.
- `NotifyService`: snackbars, including "Contact deleted · **Undo**".
- `ConfirmService`: "Are you sure?" dialog (replaces the browser's `window.confirm`).

They're created once and shared: `inject(ContactsService)`.

## Reactive forms: the contact form
`contact-form-page.ts` defines the form's structure and rules in TypeScript:
```ts
form = this.fb.group({
  firstName: ['', [Validators.required, Validators.maxLength(100)]],
  phones: this.fb.array([phoneGroup(this.fb)]),     // a list of {label, number, isPrimary}
  ...
```
- `FormArray` = a list the user can grow/shrink ("Add phone", 🗑).
- The HTML connects inputs with `formControlName="firstName"`.
- Errors show under each field (`<mat-error>`), and nothing is sent until the form is valid.
- One page handles **both** "new" and "edit": if the URL has an `id`, it loads the contact and fills the form.

**A real bug story** (good for interviews): an early version showed the *first phone number empty* in the
edit form. The `@for` loop tracked rows by position (`track $index`). When the loaded data replaced the
rows, Angular reused the old input boxes, which stayed wired to the old empty controls. Fix: `track group`
(track by the row object). The browser test now checks that the edit form shows the saved values, and we
confirmed that test fails if the bug is reintroduced.

## Angular Material
Google's ready-made components: buttons, form fields, dialogs, menus, snackbars, sidenav, paginator.
The theme (colours, dark mode) is set once in `src/styles.scss` with `mat.theme(...)`, and every component
follows it. Dark mode = `ThemeService` switches `color-scheme` between `light` and `dark`.

## Dev proxy
`frontend/proxy.conf.mjs` forwards `/api/*` from port 4200 to the backend on 5000. The browser sees one
website, so the refresh cookie works without CORS configuration.

## Try it
1. In `contact-list-page.ts` change `debounceTime(250)` to `debounceTime(2000)`, type in search, and feel the delay. Undo.
2. In `styles.scss` change `primary: mat.$azure-palette` to `mat.$violet-palette`. The whole app recolours. Undo.

## Check yourself
1. What is a component? What three files does a page usually have?
2. What is a signal, and what are `computed` and `effect` for?
3. What does lazy loading do and why is it good?
4. How does the same form page handle both "new" and "edit"?
5. Tell the `track $index` bug story in 30 seconds.
