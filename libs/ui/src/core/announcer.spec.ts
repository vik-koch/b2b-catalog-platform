import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Announce } from './announce';
import { Announcer } from './announcer';

@Component({
  imports: [Announce],
  template: `
    @if (sent()) {
      <p uiAnnounce>Sent.</p>
    }
  `,
})
class Host {
  readonly sent = signal(false);
}

const regions = () => [...document.querySelectorAll('[aria-live]')];

describe('Announcer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('says a message in one region, set after the region is there', () => {
    const announcer = TestBed.inject(Announcer);

    announcer.announce('Saved');
    expect(regions()).toHaveLength(1);
    expect(regions()[0].textContent).toBe('');

    vi.runAllTimers();
    expect(regions()[0].textContent).toBe('Saved');
  });

  it('says the same message twice by clearing it between', () => {
    const announcer = TestBed.inject(Announcer);
    announcer.announce('Saved');
    vi.runAllTimers();

    announcer.announce('Saved');
    expect(regions()[0].textContent).toBe('');
    vi.runAllTimers();

    expect(regions()).toHaveLength(1);
    expect(regions()[0].textContent).toBe('Saved');
  });

  it('says what a message drawn by an action says', async () => {
    // Rendering waits on real timers.
    vi.useRealTimers();
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(regions()).toHaveLength(0);

    fixture.componentInstance.sent.set(true);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(regions()[0].textContent).toBe('Sent.');
  });
});
