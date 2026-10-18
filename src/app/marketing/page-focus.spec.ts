import { navigationFocusTarget, splitUrl } from './page-focus';

describe('splitUrl', () => {
  it('separates path and fragment and ignores the query', () => {
    expect(splitUrl('/')).toEqual({ path: '/', fragment: null });
    expect(splitUrl('/#how')).toEqual({ path: '/', fragment: 'how' });
    expect(splitUrl('/pricing?ref=nav#faq')).toEqual({ path: '/pricing', fragment: 'faq' });
  });
});

describe('navigationFocusTarget', () => {
  let main: HTMLElement;

  beforeEach(() => {
    main = document.createElement('main');
    main.innerHTML = `
      <h1>Every stay</h1>
      <section id="how"><p class="ui-eyebrow">How it works</p><h2 id="how-title">Set up in three steps.</h2></section>
      <a id="inside" href="#">Inside link</a>`;
    document.body.append(main);
  });

  afterEach(() => main.remove());

  it('targets the heading of a fragment section', () => {
    expect(navigationFocusTarget(main, 'how', false)?.id).toBe('how-title');
  });

  it('targets the h1 of a new page unless focus is already inside the content', () => {
    expect(navigationFocusTarget(main, null, true)?.tagName).toBe('H1');
    main.querySelector<HTMLElement>('#inside')!.focus();
    expect(navigationFocusTarget(main, null, true)).toBeNull();
  });

  it('leaves focus alone when nothing changed', () => {
    expect(navigationFocusTarget(main, null, false)).toBeNull();
    expect(navigationFocusTarget(main, 'missing', false)).toBeNull();
  });
});
