import { Component, computed, inject } from '@angular/core';
import { ActiveTab } from './core/active-tab';
import { parseAddress, parseSite } from './core/address';
import { Main } from './views/main/main';
import { HomeThoughts } from './views/homethoughts/homethoughts';

@Component({
  selector: 'app-root',
  imports: [Main, HomeThoughts],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: {
    '[attr.data-site]': 'site()',
    '[class.bare]': '!address()',
  },
})
export class App {
  private readonly activeTab = inject(ActiveTab);
  protected readonly site = computed(() => parseSite(this.activeTab.url()));
  protected readonly address = computed(() => parseAddress(this.activeTab.url()));
}
