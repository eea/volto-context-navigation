import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Provider } from 'react-intl-redux';
import config from '@plone/volto/registry';
import AccordionContent from './AccordionContent';

// The Volto registry is normally populated by the project test setup; make the
// suite self-contained so `getBaseUrl` has the settings it needs.
config.set('settings', {
  ...config.settings,
  nonContentRoutes: config.settings?.nonContentRoutes || [],
});

const mockStore = configureStore();

describe('AccordionContent', () => {
  it('should render the component', () => {
    const props = {
      main: {
        url: '/test-location',
      },
      items: [
        {
          id: 'item-1',
          title: 'Item 1',
          '@id': '/item-1',
          '@type': 'Folder',
        },
      ],
      curent_location: {
        pathname: '/item-1',
      },
      data: {
        types: ['Folder'],
      },
    };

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

    const { container } = render(
      <Provider store={store}>
        <MemoryRouter>
          <AccordionContent {...props} />
        </MemoryRouter>
      </Provider>,
    );
    expect(container.querySelector('.dataset-content')).toBeInTheDocument();
  });

  it('should render nothing when there are no children left', () => {
    const store = mockStore({
      userSession: { token: '1234' },
      intl: { locale: 'en', messages: {} },
    });

    const { container } = render(
      <Provider store={store}>
        <MemoryRouter>
          <AccordionContent items={[]} data={{}} curent_location={{}} />
        </MemoryRouter>
      </Provider>,
    );
    expect(container.querySelector('.dataset-content')).toBeNull();
  });
});
