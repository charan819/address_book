// A round avatar with the contact's initials, coloured consistently from their name.

import { Component, computed, input } from '@angular/core';

const COLORS = [
  '#e53935',
  '#8e24aa',
  '#3949ab',
  '#039be5',
  '#00897b',
  '#7cb342',
  '#f4511e',
  '#6d4c41',
  '#546e7a',
  '#d81b60',
];

@Component({
  selector: 'app-avatar',
  template: `{{ initials() }}`,
  host: {
    class: 'avatar',
    '[style.background]': 'color()',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[style.font-size.px]': 'size() * 0.4',
    'aria-hidden': 'true',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      border-radius: 50%;
      color: #fff;
      font-weight: 500;
      user-select: none;
    }
  `,
})
export class Avatar {
  readonly firstName = input.required<string>();
  readonly lastName = input('');
  readonly size = input(40);

  protected readonly initials = computed(
    () => `${this.firstName().charAt(0)}${this.lastName().charAt(0)}`.toUpperCase() || '?',
  );

  protected readonly color = computed(() => {
    const name = `${this.firstName()} ${this.lastName()}`;
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return COLORS[hash % COLORS.length];
  });
}
