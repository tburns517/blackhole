import { Component, output } from '@angular/core';

export const MENU_ITEMS = [
  { id: 'account', label: 'My Account' },
  { id: 'info', label: 'How it Works' },
  { id: 'leaderboards', label: 'Leaderboards' },
  { id: 'contact', label: 'Contact' },
] as const;

export type MenuItem = (typeof MENU_ITEMS)[number]['id'];

// Just the list; the parent shows the page that's picked in its place.
@Component({
  selector: 'app-menu',
  templateUrl: './menu.html',
  styleUrl: './menu.css',
})
export class Menu {
  readonly selected = output<MenuItem>();

  protected readonly items = MENU_ITEMS;
}
