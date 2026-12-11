import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';

import { DEPLOYMENT_CONFIG } from './config/deployment-config';
import { defaultDeploymentConfig } from './config/deployment-config.fixture';
import { usePageSeo } from './page-seo';

const hidden = signal(false);

@Component({ template: '' })
class FixedPage {
  constructor() {
    usePageSeo({ name: () => 'Page', noindex: true });
  }
}

@Component({ template: '' })
class LatePage {
  constructor() {
    usePageSeo({ name: () => 'Page', noindex: () => hidden() });
  }
}

const picture = signal<string | undefined>(undefined);

@Component({ template: '' })
class ProductPage {
  constructor() {
    usePageSeo({
      name: () => 'Espresso',
      description: () => 'A dark roast.',
      image: () => picture(),
    });
  }
}

@Component({ template: '' })
class BarePage {
  constructor() {
    usePageSeo({ name: () => 'Imprint' });
  }
}

const og = (property: string) =>
  TestBed.inject(Meta).getTag(`property="${property}"`)?.content;

const robots = () => TestBed.inject(Meta).getTag('name="robots"')?.content;

beforeEach(() => {
  hidden.set(false);
  picture.set(undefined);
  TestBed.configureTestingModule({
    providers: [
      { provide: DEPLOYMENT_CONFIG, useValue: defaultDeploymentConfig },
    ],
  });
  TestBed.inject(Meta).removeTag('name="robots"');
});

describe('usePageSeo noindex', () => {
  it('marks the page and unmarks it on the way out', () => {
    const fixture = TestBed.createComponent(FixedPage);
    fixture.detectChanges();
    expect(robots()).toBe('noindex');
    fixture.destroy();
    expect(robots()).toBeUndefined();
  });

  it("leaves a non-indexable deployment's own tag as it is", () => {
    TestBed.inject(Meta).addTag({
      name: 'robots',
      content: 'noindex, nofollow',
    });
    const fixture = TestBed.createComponent(FixedPage);
    fixture.detectChanges();
    expect(robots()).toBe('noindex, nofollow');
    fixture.destroy();
    expect(robots()).toBe('noindex, nofollow');
  });

  it('follows a page that learns late whether it is hidden', () => {
    const fixture = TestBed.createComponent(LatePage);
    fixture.detectChanges();
    expect(robots()).toBeUndefined();
    hidden.set(true);
    fixture.detectChanges();
    expect(robots()).toBe('noindex');
    hidden.set(false);
    fixture.detectChanges();
    expect(robots()).toBeUndefined();
  });
});

describe('usePageSeo link preview (NFR-SEO-06)', () => {
  const { name, tagline, shareImage } = defaultDeploymentConfig.branding;

  it("shows the page's name, description and picture", () => {
    picture.set('/media/espresso.webp');
    const fixture = TestBed.createComponent(ProductPage);
    fixture.detectChanges();
    expect(og('og:title')).toBe('Espresso');
    expect(og('og:description')).toBe('A dark roast.');
    expect(og('og:image')).toBe('/media/espresso.webp');
    expect(og('og:site_name')).toBe(name);
    const card = TestBed.inject(Meta).getTag('name="twitter:card"');
    expect(card?.content).toBe('summary_large_image');
  });

  it("falls back to the shop's tagline and picture", () => {
    const fixture = TestBed.createComponent(BarePage);
    fixture.detectChanges();
    expect(og('og:description')).toBe(tagline);
    expect(og('og:image')).toBe(`/${shareImage}`);
  });

  it("says no more than the shop's name for a page out of the index", () => {
    const fixture = TestBed.createComponent(FixedPage);
    fixture.detectChanges();
    expect(og('og:title')).toBe(name);
    expect(og('og:description')).toBeUndefined();
    expect(og('og:image')).toBeUndefined();
  });

  it('leaves nothing behind for the next page', () => {
    picture.set('/media/espresso.webp');
    const fixture = TestBed.createComponent(ProductPage);
    fixture.detectChanges();
    fixture.destroy();
    expect(og('og:title')).toBeUndefined();
    expect(og('og:image')).toBeUndefined();
  });
});
