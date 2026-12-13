import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ADMIN_TEXT } from '../../../platform/config/admin-text';
import { defaultAdminText } from '../../../platform/config/admin-text.fixture';
import { DragGrip, isGripDrop } from './drag-grip';

@Component({
  imports: [CdkDropList, CdkDrag, DragGrip],
  template: `
    <ul
      cdkDropList
      [cdkDropListDisabled]="locked()"
      (cdkDropListDropped)="drops.push($event)"
    >
      @for (row of rows; track row) {
        <li cdkDrag><app-drag-grip />{{ row }}</li>
      }
    </ul>
    <ul cdkDropList cdkDropListSortingDisabled>
      <li cdkDrag>
        <app-drag-grip
          [sortsList]="false"
          [place]="{ index: 1, count: 3 }"
          (moved)="moved.push($event)"
        />
      </li>
    </ul>
  `,
})
class Host {
  readonly rows = ['a', 'b', 'c'];
  readonly locked = signal(false);
  readonly drops: CdkDragDrop<unknown>[] = [];
  readonly moved: number[] = [];
}

async function setup() {
  TestBed.configureTestingModule({
    providers: [{ provide: ADMIN_TEXT, useValue: defaultAdminText }],
  });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const root: HTMLElement = fixture.nativeElement;
  const grips = [
    ...root.querySelectorAll<HTMLButtonElement>('li > app-drag-grip > button'),
  ];
  const press = (grip: HTMLElement, key: string, altKey = true) =>
    grip.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        altKey,
        bubbles: true,
        cancelable: true,
      }),
    );
  const host = fixture.componentInstance;
  const moves = () =>
    host.drops.map((drop) => [drop.previousIndex, drop.currentIndex]);
  return { fixture, root, grips, press, host, moves };
}

describe('DragGrip', () => {
  it('moves its row by Alt and an arrow key', async () => {
    const { grips, press, moves } = await setup();

    press(grips[1], 'ArrowDown');
    press(grips[1], 'ArrowUp');
    press(grips[1], 'ArrowRight');

    expect(moves()).toEqual([
      [1, 2],
      [1, 0],
      [1, 2],
    ]);
  });

  it('leaves the plain arrows to the list', async () => {
    const { grips, press, moves } = await setup();

    press(grips[1], 'ArrowDown', false);

    expect(moves()).toEqual([]);
  });

  it('marks its drops apart from those of a drag', async () => {
    const { grips, press, host } = await setup();

    press(grips[0], 'ArrowDown');

    expect(isGripDrop(host.drops[0])).toBe(true);
  });

  it('asks for no move past the ends', async () => {
    const { grips, press, moves } = await setup();

    press(grips[0], 'ArrowUp');
    press(grips[2], 'ArrowDown');

    expect(moves()).toEqual([]);
  });

  it('offers the moves as buttons when pressed, the impossible ones off', async () => {
    const { fixture, root, grips, moves } = await setup();

    grips[0].click();
    await fixture.whenStable();
    const items = [
      ...root.querySelectorAll<HTMLButtonElement>('ui-popover button'),
    ];

    expect(
      items.map((item) => [item.textContent?.trim(), item.disabled]),
    ).toEqual([
      [defaultAdminText.actions.moveUp, true],
      [defaultAdminText.actions.moveDown, false],
      [defaultAdminText.actions.moveToTop, true],
      [defaultAdminText.actions.moveToBottom, false],
    ]);
    items[3].click();
    await fixture.whenStable();
    expect(moves()).toEqual([[0, 2]]);
    expect(root.querySelector('ui-popover')).toBeNull();
  });

  it('puts the focus on the first move it can make, and Tab closes it', async () => {
    const { fixture, root, grips } = await setup();
    document.body.appendChild(root);

    grips[0].click();
    await fixture.whenStable();

    expect(document.activeElement?.textContent?.trim()).toBe(
      defaultAdminText.actions.moveDown,
    );
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      }),
    );
    await fixture.whenStable();
    expect(root.querySelector('ui-popover')).toBeNull();
    root.remove();
  });

  it('does nothing while the list is locked', async () => {
    const { fixture, host, grips, press, moves } = await setup();
    host.locked.set(true);
    await fixture.whenStable();

    press(grips[0], 'ArrowDown');
    grips[0].click();
    await fixture.whenStable();

    expect(moves()).toEqual([]);
    expect(grips[0].getAttribute('aria-disabled')).toBe('true');
  });

  it('hands a list that orders itself the index asked for', async () => {
    const { root, host, press } = await setup();
    const grip = root.querySelector<HTMLElement>(
      'ul:last-child app-drag-grip button',
    );
    if (!grip) throw new Error('no grip');

    press(grip, 'ArrowUp');
    press(grip, 'ArrowDown');

    expect(host.moved).toEqual([0, 2]);
    expect(host.drops).toEqual([]);
  });
});
