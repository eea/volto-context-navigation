import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Provider } from 'react-intl-redux';
import config from '@plone/volto/registry';
import { getBaseUrl } from '@plone/volto/helpers/Url/Url';
import { GET_CONTENT } from '@plone/volto/constants/ActionTypes';

import Accordion from './Accordion';
import { normalizePath } from './helpers';

// The Volto registry is normally populated by the project test setup; make the
// suite self-contained so `getBaseUrl` has the settings it needs.
config.set('settings', {
  ...config.settings,
  nonContentRoutes: config.settings?.nonContentRoutes || [],
});

const mockStore = configureStore();

const items = [
  {
    id: 'mammals',
    title: 'Mammals',
    '@id': '/root/mammals',
    '@type': 'Folder',
    href: '/root/mammals',
  },
  {
    id: 'birds',
    title: 'Birds',
    '@id': '/root/birds',
    '@type': 'Folder',
    href: '/root/birds',
  },
];

const searchResults = [
  {
    id: 'mammals',
    title: 'Mammals',
    '@id': '/root/mammals',
    '@type': 'Folder',
    getObjPositionInParent: 1,
  },
  {
    id: 'dogs',
    title: 'Dogs',
    '@id': '/root/mammals/dogs',
    '@type': 'Folder',
    getObjPositionInParent: 1,
  },
];

const renderAccordion = (store, data = {}) =>
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Accordion
          items={items}
          curent_location="/root/mammals"
          data={{ root_path: '/root', ...data }}
        />
      </MemoryRouter>
    </Provider>,
  );

describe('RASTAccordion', () => {
  it('should render the component', () => {
    const store = mockStore({
      userSession: { token: '1234' },
      intl: {
        locale: 'en',
        messages: {},
      },
      content: {
        subrequests: {},
      },
    });

    const { container } = renderAccordion(store);
    expect(container.querySelector('.accordion')).toBeInTheDocument();
  });

  it('uses a single request for the whole subtree instead of one per item', () => {
    const store = mockStore({
      userSession: { token: '1234' },
      intl: { locale: 'en', messages: {} },
      content: { subrequests: {} },
      search: { subrequests: {} },
    });

    renderAccordion(store);

    const types = store.getActions().map((action) => action.type);
    expect(types.filter((type) => type === GET_CONTENT)).toHaveLength(0);
    expect(
      store.getActions().filter((action) => action.request?.path),
    ).toHaveLength(1);
  });

  it('renders the children found in the subtree search results', () => {
    const store = mockStore({
      userSession: { token: '1234' },
      intl: { locale: 'en', messages: {} },
      content: { subrequests: {} },
      search: {
        subrequests: {
          '/root::depth=1': { loaded: true, items: searchResults },
        },
      },
    });

    renderAccordion(store);

    expect(screen.getByText('Dogs')).toBeInTheDocument();
    // Nothing left to fetch: the children came with the subtree search.
    expect(store.getActions()).toHaveLength(0);
  });

  it('does not request anything when all levels are already in `items`', () => {
    const store = mockStore({
      userSession: { token: '1234' },
      intl: { locale: 'en', messages: {} },
      content: { subrequests: {} },
      search: { subrequests: {} },
    });

    renderAccordion(store, { depth: 1 });

    expect(store.getActions()).toHaveLength(0);
  });

  it('handles a null root path without throwing', () => {
    const store = mockStore({
      userSession: { token: '1234' },
      intl: { locale: 'en', messages: {} },
      content: { subrequests: {} },
      search: { subrequests: {} },
    });
    const previousSettings = config.settings;
    config.set('settings', {
      ...previousSettings,
      nonContentRoutes: ['/login'],
    });
    try {
      // getBaseUrl is memoized, so ensure this test exercises the current
      // registry settings rather than a prior lookup for null.
      getBaseUrl.cache?.clear?.();

      expect(() => normalizePath(null)).not.toThrow();
      expect(() => renderAccordion(store, { root_path: null })).not.toThrow();
    } finally {
      config.set('settings', previousSettings);
      getBaseUrl.cache?.clear?.();
    }
  });
});
