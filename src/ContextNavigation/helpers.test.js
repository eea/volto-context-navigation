import config from '@plone/volto/registry';

import {
  DEFAULT_DEPTH,
  flattenDescendants,
  getChildren,
  getDepth,
  groupItemsByParent,
  normalizePath,
  stripAppPrefix,
} from './helpers';

// The Volto registry is normally populated by the project test setup; make the
// suite self-contained so `getBaseUrl` has the settings it needs.
config.set('settings', {
  ...config.settings,
  nonContentRoutes: config.settings?.nonContentRoutes || [],
});

describe('normalizePath', () => {
  it('collapses duplicate and trailing slashes', () => {
    expect(normalizePath('/en//foo/')).toBe('/en/foo');
    expect(normalizePath('/')).toBe('/');
  });
});

describe('site served under a subpath (prefixPath)', () => {
  const previous = config.settings;

  beforeEach(() => {
    config.set('settings', {
      ...previous,
      prefixPath: '/marine',
      apiPath: 'https://demo-wise.02pre.eea.europa.eu/marine',
      publicURL: 'https://demo-wise.02pre.eea.europa.eu/marine',
    });
  });

  afterEach(() => {
    config.set('settings', previous);
  });

  it('strips the prefix of a flattened item url', () => {
    expect(normalizePath('/marine/europe-seas/state/')).toBe(
      '/europe-seas/state',
    );
  });

  it('keeps a root_path that has no prefix untouched', () => {
    expect(normalizePath('/europe-seas/state')).toBe('/europe-seas/state');
  });

  it('strips the prefix only once', () => {
    expect(stripAppPrefix('/marine/marine')).toBe('/marine');
    expect(normalizePath('/marine/marine/foo')).toBe('/marine/foo');
  });

  it('strips absolute API urls', () => {
    expect(
      normalizePath(
        'https://demo-wise.02pre.eea.europa.eu/marine/europe-seas/state',
      ),
    ).toBe('/europe-seas/state');
  });

  it('matches the children of a root_path with prefixed item ids', () => {
    const items = [
      {
        '@id': 'https://demo-wise.02pre.eea.europa.eu/marine/root',
        title: 'Root',
      },
      {
        '@id': 'https://demo-wise.02pre.eea.europa.eu/marine/root/child',
        title: 'Child',
        getObjPositionInParent: 1,
      },
    ];
    const byParent = groupItemsByParent(items, '/root');
    expect(getChildren(byParent, '/root')).toHaveLength(1);
  });
});

describe('getDepth', () => {
  it('defaults to 0 so only the children of the root path are shown', () => {
    expect(DEFAULT_DEPTH).toBe(0);
    expect(getDepth({})).toBe(0);
    expect(getDepth()).toBe(0);
  });

  it('accepts the string values coming from the sidebar number widget', () => {
    expect(getDepth({ depth: '2' })).toBe(2);
  });

  it('ignores invalid and negative values', () => {
    expect(getDepth({ depth: '' })).toBe(0);
    expect(getDepth({ depth: null })).toBe(0);
    expect(getDepth({ depth: 'abc' })).toBe(0);
    expect(getDepth({ depth: -3 })).toBe(0);
  });
});

describe('groupItemsByParent', () => {
  const items = [
    {
      id: 'dogs',
      title: 'Dogs',
      '@id': '/root/mammals/dogs',
      getObjPositionInParent: 1,
    },
    {
      id: 'birds',
      title: 'Birds',
      '@id': '/root/birds',
      getObjPositionInParent: 2,
    },
    {
      id: 'mammals',
      title: 'Mammals',
      '@id': '/root/mammals',
      getObjPositionInParent: 1,
    },
    {
      id: 'cats',
      title: 'Cats',
      '@id': '/root/mammals/cats',
      getObjPositionInParent: 2,
    },
    { id: 'root', title: 'Root', '@id': '/root' },
    { id: 'other', title: 'Other', '@id': '/other/page' },
  ];

  it('groups the descendants by their parent path, in folder order', () => {
    const byParent = groupItemsByParent(items, '/root');

    expect(byParent.get('/root').map((item) => item.id)).toEqual([
      'mammals',
      'birds',
    ]);
    expect(
      getChildren(byParent, '/root/mammals').map((item) => item.id),
    ).toEqual(['dogs', 'cats']);
  });

  it('drops the root path and anything outside of it', () => {
    const byParent = groupItemsByParent(items, '/root');

    expect(getChildren(byParent, '/other')).toEqual([]);
    expect(byParent.get('/')).toBeUndefined();
  });

  it('returns no children for an unknown path', () => {
    expect(getChildren(groupItemsByParent(items, '/root'), '/nope')).toEqual(
      [],
    );
    expect(getChildren(undefined, '/root')).toEqual([]);
  });
});

describe('flattenDescendants', () => {
  const items = [
    {
      id: 'dogs',
      title: 'Dogs',
      '@id': '/root/mammals/dogs',
      getObjPositionInParent: 1,
    },
    {
      id: 'birds',
      title: 'Birds',
      '@id': '/root/birds',
      getObjPositionInParent: 2,
    },
    {
      id: 'mammals',
      title: 'Mammals',
      '@id': '/root/mammals',
      getObjPositionInParent: 1,
    },
    {
      id: 'cats',
      title: 'Cats',
      '@id': '/root/mammals/cats',
      getObjPositionInParent: 2,
    },
  ];

  it('puts every parent before its own children and keeps folder order', () => {
    expect(flattenDescendants(items, '/root').map((item) => item.id)).toEqual([
      'mammals',
      'dogs',
      'cats',
      'birds',
    ]);
  });

  it('drops the root path and anything outside of it', () => {
    expect(
      flattenDescendants(
        [
          { id: 'root', '@id': '/root' },
          { id: 'other', '@id': '/other/page' },
          ...items,
        ],
        '/root',
      ).map((item) => item.id),
    ).toEqual(['mammals', 'dogs', 'cats', 'birds']);
  });

  it('falls back to the title when there is no position metadata', () => {
    expect(
      flattenDescendants(
        [
          { id: 'b', title: 'b', '@id': '/root/b' },
          { id: 'a', title: 'a', '@id': '/root/a' },
        ],
        '/root',
      ).map((item) => item.id),
    ).toEqual(['a', 'b']);
  });
});
