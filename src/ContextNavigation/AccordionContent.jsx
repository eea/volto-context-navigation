import React from 'react';
import { List } from 'semantic-ui-react';
import { Link } from 'react-router-dom';
import { compose } from 'redux';
import { flattenToAppURL, getBaseUrl } from '@plone/volto/helpers/Url/Url';
import { normalizePath } from './helpers';

/**
 * Render the children of a navigation entry. The children are passed in by the
 * `Accordion`, which fetches them together with the whole subtree in a single
 * `@search` request, so this component stays presentational.
 */
const AccordionContent = (props) => {
  const {
    curent_location,
    items = [],
    data: { types = [] },
  } = props;

  const filteredItems = items.filter((item) =>
    types.length ? types.includes(item['@type']) : item,
  );
  const currentPath = normalizePath(curent_location?.pathname);

  return filteredItems.length ? (
    <div className="dataset-content">
      <div>
        {filteredItems.map((item) => {
          const itemHref = flattenToAppURL(
            getBaseUrl(item?.['@id'] || item?.url || ''),
          );
          const itemPath = normalizePath(itemHref);
          const isActive =
            itemPath === '/'
              ? currentPath === '/'
              : currentPath === itemPath ||
                currentPath.startsWith(`${itemPath}/`);

          return (
            <List.Item
              key={item.id || item?.['@id'] || itemHref}
              className={isActive ? 'active' : ''}
            >
              <List.Content>
                <div className="dataset-item">
                  <Link to={itemHref}>{item.title}</Link>
                </div>
              </List.Content>
            </List.Item>
          );
        })}
      </div>
    </div>
  ) : null;
};

export default compose()(AccordionContent);
