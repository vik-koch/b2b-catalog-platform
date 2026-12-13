import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { DialogPanel } from './dialog-panel';

// jsdom's <dialog> has no showModal/close: these keep `open` as a browser does.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
});

@Component({
  imports: [DialogPanel],
  template: `
    <button id="opener" type="button">Open</button>
    @if (open()) {
      <dialog uiDialogPanel [held]="held()">
        <button id="inside" type="button">Cancel</button>
      </dialog>
    }
  `,
})
class Host {
  readonly open = signal(false);
  readonly held = signal(false);
}

function setUp() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  const opener = fixture.nativeElement.querySelector('#opener') as HTMLElement;
  opener.focus();
  return { fixture, host: fixture.componentInstance, opener };
}

const dialogIn = (root: HTMLElement) =>
  root.querySelector('dialog') as HTMLDialogElement | null;

describe('DialogPanel', () => {
  afterEach(() => vi.mocked(HTMLDialogElement.prototype.showModal).mockClear());

  it('opens as a modal once drawn', async () => {
    const { fixture, host } = setUp();

    host.open.set(true);
    await fixture.whenStable();

    expect(dialogIn(fixture.nativeElement)?.open).toBe(true);
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1);
  });

  it('waits while held', async () => {
    const { fixture, host } = setUp();
    host.held.set(true);
    host.open.set(true);
    await fixture.whenStable();
    expect(dialogIn(fixture.nativeElement)?.open).toBe(false);

    host.held.set(false);
    await fixture.whenStable();

    expect(dialogIn(fixture.nativeElement)?.open).toBe(true);
  });

  it('gives the focus back to the opener when removed', async () => {
    const { fixture, host, opener } = setUp();
    host.open.set(true);
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('#inside') as HTMLElement).focus();

    host.open.set(false);
    await fixture.whenStable();

    expect(dialogIn(fixture.nativeElement)).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('leaves the focus where the host has put it', async () => {
    const { fixture, host } = setUp();
    const elsewhere = document.createElement('button');
    document.body.appendChild(elsewhere);
    host.open.set(true);
    await fixture.whenStable();

    elsewhere.focus();
    host.open.set(false);
    await fixture.whenStable();

    expect(document.activeElement).toBe(elsewhere);
    elsewhere.remove();
  });

  it('does not focus an opener that is gone', async () => {
    const { fixture, host, opener } = setUp();
    host.open.set(true);
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('#inside') as HTMLElement).focus();

    opener.remove();
    host.open.set(false);
    await fixture.whenStable();

    expect(document.activeElement).toBe(document.body);
  });
});
