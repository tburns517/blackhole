import { DestroyRef, Injectable, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ActiveTab {
  private readonly currentUrl = signal<string | null>(null);
  readonly url = this.currentUrl.asReadonly();

  private tabId: number | null = null;

  constructor() {
    // `ng serve` runs the app in a plain browser tab where the extension APIs
    // are absent; leaving the URL null renders the empty state instead of crashing.
    if (typeof chrome === 'undefined' || !chrome.tabs) {
      return;
    }

    const onUpdated = (tabId: number, changeInfo: chrome.tabs.OnUpdatedInfo) => {
      if (tabId === this.tabId && changeInfo.url) {
        this.currentUrl.set(changeInfo.url);
      }
    };

    const onActivated = (activeInfo: chrome.tabs.OnActivatedInfo) => {
      this.tabId = activeInfo.tabId;
      chrome.tabs.get(activeInfo.tabId).then((tab) => this.currentUrl.set(tab.url ?? null));
    };

    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.onActivated.addListener(onActivated);

    inject(DestroyRef).onDestroy(() => {
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.tabs.onActivated.removeListener(onActivated);
    });

    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      if (tab) {
        this.tabId = tab.id ?? null;
        this.currentUrl.set(tab.url ?? null);
      }
    });
  }
}
