// The frame around every logged-in page: top toolbar + side navigation menu.
// On small screens the menu slides over the content; on wide screens it stays open.

import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);

  protected readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 800px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly navItems = [
    { label: 'Contacts', icon: 'contacts', link: '/contacts', query: {} },
    { label: 'Favourites', icon: 'star', link: '/contacts', query: { favorite: 'true' } },
    { label: 'Tags', icon: 'label', link: '/tags', query: {} },
    { label: 'Trash', icon: 'delete', link: '/trash', query: {} },
    { label: 'Settings', icon: 'settings', link: '/settings', query: {} },
  ];

  /** On mobile, close the menu after choosing a page. */
  protected closeIfMobile(sidenav: MatSidenav): void {
    if (this.isMobile()) sidenav.close();
  }
}
