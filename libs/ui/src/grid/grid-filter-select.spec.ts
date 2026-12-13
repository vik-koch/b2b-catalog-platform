import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { GridFilterOption, GridFilterSelect } from './grid-filter-select';

function render(options: GridFilterOption[]) {
  TestBed.configureTestingModule({
    imports: [GridFilterSelect],
    providers: [provideRouter([])],
  });
  const fixture = TestBed.createComponent(GridFilterSelect);
  fixture.componentRef.setInput('param', 'category');
  fixture.componentRef.setInput('options', options);
  fixture.detectChanges();
  const select = () =>
    (fixture.nativeElement as HTMLElement).querySelector('select');
  const set = (next: GridFilterOption[]) => {
    fixture.componentRef.setInput('options', next);
    fixture.detectChanges();
  };
  return { select, set };
}

const all = { value: '', label: 'All categories' };

describe('GridFilterSelect', () => {
  // Firefox sizes a select by the options it was first laid out with, and the
  // select sizes its column, so options arriving late must get a new element.
  it('draws a new select when the options arrive', () => {
    const { select, set } = render([all]);
    const first = select();

    set([all, { value: 'beans', label: 'Coffee Beans' }]);

    expect(select()).not.toBe(first);
    expect(select()?.options).toHaveLength(2);
  });

  it('keeps the select when an equal list comes again', () => {
    const options = [all, { value: 'beans', label: 'Coffee Beans' }];
    const { select, set } = render(options);
    const first = select();

    set(options.map((option) => ({ ...option })));

    expect(select()).toBe(first);
  });
});
