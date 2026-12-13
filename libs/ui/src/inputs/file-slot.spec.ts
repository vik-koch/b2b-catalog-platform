import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';

import { FileSlot } from './file-slot';

@Component({
  imports: [FileSlot],
  template: `
    <ui-file-slot
      #slot
      accept=".pdf"
      chooseLabel="Choose a file"
      labelledBy="slot-label"
      busyLabel="Uploading…"
      caption="PDF · 2 kB"
      [fileName]="fileName()"
      [busy]="busy()"
      [replaceable]="replaceable()"
      (picked)="picked.push($event)"
    >
      <button type="button" class="replace" (click)="slot.open()">
        Replace
      </button>
    </ui-file-slot>
  `,
})
class Host {
  readonly fileName = signal<string | null>(null);
  readonly busy = signal(false);
  readonly replaceable = signal(false);
  readonly picked: File[] = [];
}

async function render(
  state: Partial<{ fileName: string; busy: boolean }> = {},
) {
  TestBed.configureTestingModule({ imports: [Host] });
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  host.fileName.set(state.fileName ?? null);
  host.busy.set(state.busy ?? false);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  // Attached, so a paste on the body reaches the document's listener.
  document.body.appendChild(root);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  return { fixture, host, root, settle };
}

const pdf = () =>
  new File(['%PDF-'], 'profile.pdf', { type: 'application/pdf' });

function drop(target: EventTarget, files: File[]): void {
  const event = new Event('drop', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { files } });
  target.dispatchEvent(event);
}

describe('FileSlot', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('hands over a picked file, and clears the picker for the same one again', async () => {
    const { host, root } = await render();
    const picker = root.querySelector<HTMLInputElement>('input[type=file]');
    if (!picker) throw new Error('no picker');
    const file = pdf();

    Object.defineProperty(picker, 'files', { value: [file] });
    picker.dispatchEvent(new Event('change'));

    expect(host.picked).toEqual([file]);
    expect(picker.value).toBe('');
  });

  it('names the drop zone by its field and by what it says', async () => {
    const { root } = await render();
    const zone = root.querySelector<HTMLButtonElement>('button[type=button]');
    const ids = zone?.getAttribute('aria-labelledby')?.split(' ') ?? [];

    expect(ids[0]).toBe('slot-label');
    expect(document.getElementById(ids[1])?.textContent?.trim()).toBe(
      'Choose a file',
    );
  });

  it('stops taking files at once while busy, but names it only once it lasts', async () => {
    const { host, root } = await render();
    // After the first render: whenStable never settles under fake timers.
    vi.useFakeTimers();
    host.busy.set(true);
    TestBed.tick();

    const zone = root.querySelector<HTMLButtonElement>('button[uidropzone]');
    expect(zone?.disabled).toBe(true);
    expect(zone?.textContent).toContain('Choose a file');

    vi.advanceTimersByTime(600);
    TestBed.tick();
    expect(zone?.textContent).toContain('Uploading…');

    drop(zone as HTMLElement, [pdf()]);
    expect(host.picked).toEqual([]);
  });

  it('draws a held file as its row, with the caller’s actions', async () => {
    const { root } = await render({ fileName: 'profile.pdf' });

    expect(root.querySelector('button[uidropzone]')).toBeNull();
    expect(root.textContent).toContain('profile.pdf');
    expect(root.textContent).toContain('PDF · 2 kB');
    expect(root.querySelector('button.replace')).not.toBeNull();
  });

  it('opens the picker for a projected action', async () => {
    const { root } = await render({ fileName: 'profile.pdf' });
    const picker = root.querySelector<HTMLInputElement>('input[type=file]');
    const click = vi.spyOn(picker as HTMLInputElement, 'click');

    root.querySelector<HTMLButtonElement>('button.replace')?.click();

    expect(click).toHaveBeenCalled();
  });

  it('takes a file dropped on a held one only where it may replace it', async () => {
    const { host, root, settle } = await render({ fileName: 'profile.pdf' });
    const row = root.querySelector('ui-file-row') as HTMLElement;

    drop(row, [pdf()]);
    expect(host.picked).toEqual([]);

    host.replaceable.set(true);
    await settle();
    const file = pdf();
    drop(row, [file]);
    expect(host.picked).toEqual([file]);
  });
});
