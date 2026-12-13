import { TestBed } from '@angular/core/testing';
import { onTestFinished } from 'vitest';

import { PointerFocus } from './pointer-focus';

// The listeners go with the service, which TestBed destroys after each test.
function setup() {
  const a = document.body.appendChild(document.createElement('input'));
  const b = document.body.appendChild(document.createElement('input'));
  onTestFinished(() => {
    a.remove();
    b.remove();
  });
  TestBed.inject(PointerFocus);
  const press = (el: Element) =>
    el.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  const key = (el: Element) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
  return { a, b, press, key };
}

const marked = (el: Element) => el.hasAttribute('data-pointer-focus');

describe('PointerFocus', () => {
  it('marks a field focused by a press', () => {
    const { a, press } = setup();

    press(a);
    a.focus();

    expect(marked(a)).toBe(true);
  });

  it('leaves a field reached by the keyboard unmarked', () => {
    const { a, b, press, key } = setup();

    press(a);
    a.focus();
    key(a);
    b.focus();

    expect(marked(a)).toBe(false);
    expect(marked(b)).toBe(false);
  });

  it('keeps the mark while the pressed field is typed in', () => {
    const { a, press, key } = setup();

    press(a);
    a.focus();
    key(a);

    expect(marked(a)).toBe(true);
  });
});
