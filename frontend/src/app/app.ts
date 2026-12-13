// The root component. It only hosts the router; each page is chosen by app.routes.ts.

import { Component, inject } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class App {
  constructor() {
    // Use the "Material Symbols" icon font loaded in index.html.
    inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
    // Create the theme service now so the saved light/dark choice applies immediately.
    inject(ThemeService);
  }
}
