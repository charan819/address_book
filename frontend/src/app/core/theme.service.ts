// Light / dark mode. Remembers the choice in localStorage (it's not sensitive data).

import { effect, Injectable, signal } from '@angular/core';

type Theme = 'light' | 'dark';
const KEY = 'address-book-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(this.initialTheme());

  constructor() {
    // Whenever the signal changes, apply it to the page and remember it.
    effect(() => {
      document.body.style.colorScheme = this.theme();
      localStorage.setItem(KEY, this.theme());
    });
  }

  toggle(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  private initialTheme(): Theme {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
