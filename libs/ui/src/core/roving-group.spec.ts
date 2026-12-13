import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { RovingGroup } from './roving-group';
import { RovingItem } from './roving-item';

// The DOM here lays nothing out: each item is placed by hand, two to a row.
function place(items: Element[]) {
  items.forEach((item, i) => {
    const rect = new DOMRect((i % 2) * 100, Math.floor(i / 2) * 100, 90, 90);
    item.getBoundingClientRect = () => rect;
    for (const el of [item, ...item.querySelectorAll('*')])
      el.getClientRects = () => [rect] as unknown as DOMRectList;
  });
}

@Component({
  imports: [RovingGroup, RovingItem],
  template: `
    <ul uiRovingGroup>
      @for (card of cards(); track card) {
        <li uiRovingItem>
          <a href="#" data-roving-entry>{{ card }}</a>
          <button type="button">Add {{ card }}</button>
          <div uiRovingGroup>
            <label uiRovingItem [current]="true">
              <input type="radio" data-roving-entry [name]="card" />
            </label>
            <button type="button" uiRovingItem>Box</button>
          </div>
        </li>
      }
    </ul>
    <div uiRovingGroup>
      <button type="button" uiRovingItem>A</button>
      <button type="button" uiRovingItem [current]="pressed() === 'B'">
        B
      </button>
    </div>
  `,
})
class Host {
  readonly cards = signal(['one', 'two', 'three']);
  readonly pressed = signal('B');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const root: HTMLElement = fixture.nativeElement;
  const cards = () => [...root.querySelectorAll('li')];
  place(cards());
  const tabbable = () =>
    [...root.querySelectorAll<HTMLElement>('a, button, input')]
      .filter((el) => el.tabIndex >= 0)
      .map((el) => el.textContent?.trim() || el.getAttribute('name'));
  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });
    document.activeElement?.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const settle = () => new Promise<void>((r) => setTimeout(r));
  return { fixture, root, cards, tabbable, press, settle };
}

function one<T extends Element>(root: Element, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`no ${selector}`);
  return found;
}

const focused = () => document.activeElement?.textContent?.trim();

describe('RovingGroup', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('leaves one entry and its own controls in the tab order', async () => {
    const { tabbable } = await setup();

    expect(tabbable()).toEqual(['one', 'Add one', 'one', 'B']);
  });

  it('moves along the run and down to the nearest item below', async () => {
    const { root, press } = await setup();
    one<HTMLElement>(root, 'a').focus();

    press('ArrowRight');
    expect(focused()).toBe('two');
    // The short last row's only item is the nearest below either column.
    press('ArrowDown');
    expect(focused()).toBe('three');
    press('ArrowUp');
    expect(focused()).toBe('one');
    press('ArrowUp');
    expect(focused()).toBe('one');
    press('End');
    expect(focused()).toBe('three');
  });

  it('hands the tab order to the item last focused', async () => {
    const { root, tabbable, press } = await setup();
    one<HTMLElement>(root, 'a').focus();

    press('ArrowRight');

    expect(tabbable()).toEqual(['two', 'Add two', 'two', 'B']);
  });

  it('keeps an arrow from the page where nothing lies that way', async () => {
    const { root, press } = await setup();
    one<HTMLElement>(root, 'a').focus();

    expect(press('ArrowLeft')).toBe(true);
    expect(focused()).toBe('one');
  });

  it('leaves the keys of a control inside an item alone', async () => {
    const { root, press } = await setup();
    one<HTMLElement>(root, 'li button').focus();

    expect(press('ArrowRight')).toBe(false);
    expect(focused()).toBe('Add one');
  });

  it('checks a radio arrowed onto', async () => {
    const { root, press } = await setup();
    const box = one<HTMLElement>(root, 'li [uiRovingGroup] button');
    box.focus();

    press('ArrowLeft');

    const radio = one<HTMLInputElement>(root, 'li input');
    expect(document.activeElement).toBe(radio);
    expect(radio.checked).toBe(true);
  });

  it('starts at the current item until one is focused', async () => {
    const { fixture, tabbable, settle } = await setup();

    fixture.componentInstance.pressed.set('A');
    fixture.detectChanges();
    await settle();

    expect(tabbable().at(-1)).toBe('A');
  });

  it('takes in an item added to the run', async () => {
    const { fixture, tabbable, settle } = await setup();

    fixture.componentInstance.cards.set(['zero', 'one', 'two', 'three']);
    fixture.detectChanges();
    await settle();

    expect(tabbable()).toEqual(['zero', 'Add zero', 'zero', 'B']);
  });

  it('hands the focus of a removed item to the one in its place', async () => {
    const { fixture, root, cards, settle } = await setup();
    one<HTMLElement>(cards()[1], 'button').focus();

    fixture.componentInstance.cards.set(['one', 'three']);
    fixture.detectChanges();
    await settle();

    expect(document.activeElement).toBe(one(root, 'li:nth-child(2) a'));
    expect(focused()).toBe('three');
  });

  it('hands it to the last item where the last was removed', async () => {
    const { fixture, cards, settle } = await setup();
    one<HTMLElement>(cards()[2], 'a').focus();

    fixture.componentInstance.cards.set(['one', 'two']);
    fixture.detectChanges();
    await settle();

    expect(focused()).toBe('two');
  });

  it('leaves a focus that has moved elsewhere', async () => {
    const { fixture, root, cards, settle } = await setup();
    one<HTMLElement>(cards()[1], 'a').focus();
    const elsewhere = one<HTMLElement>(
      root,
      ':scope > div[data-roving-group] > button:last-child',
    );
    elsewhere.focus();

    fixture.componentInstance.cards.set(['one', 'three']);
    fixture.detectChanges();
    await settle();

    expect(document.activeElement).toBe(elsewhere);
  });
});

@Component({
  imports: [RovingGroup, RovingItem],
  template: `
    <ul uiRovingGroup class="rows">
      <li uiRovingItem><a href="#">one</a><button type="button">x</button></li>
      <li uiRovingItem><a href="#">two</a><button type="button">y</button></li>
    </ul>
    <div uiRovingGroup class="views" [followFocus]="true">
      @for (view of views; track view) {
        <span uiRovingItem [current]="view === shown()">
          <a href="#" (click)="$event.preventDefault(); shown.set(view)">
            {{ view }}
          </a>
        </span>
      }
    </div>
  `,
})
class Rows {
  readonly views = ['a', 'b'];
  readonly shown = signal('a');
}

describe('RovingGroup without marked entries', () => {
  afterEach(() => (document.body.innerHTML = ''));

  async function setup() {
    const fixture = TestBed.createComponent(Rows);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    place([...root.querySelectorAll('.rows li')]);
    place([...root.querySelectorAll('.views span')]);
    return { fixture, root };
  }
  const press = (key: string) =>
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );

  it('enters a row at its first control', async () => {
    const { root } = await setup();
    const rows = [
      ...root.querySelectorAll<HTMLElement>('.rows a, .rows button'),
    ];

    expect(rows.map((el) => el.tabIndex)).toEqual([0, 0, -1, -1]);
  });

  it('keeps that entry once it is out of the tab order', async () => {
    const { root } = await setup();
    one<HTMLElement>(root, '.rows a').focus();

    press('ArrowRight');
    press('ArrowLeft');

    expect(document.activeElement?.textContent).toBe('one');
  });

  it('opens what it arrows onto where it follows the focus', async () => {
    const { fixture, root } = await setup();
    one<HTMLElement>(root, '.views a').focus();

    press('ArrowRight');
    await fixture.whenStable();

    expect(fixture.componentInstance.shown()).toBe('b');
  });
});
