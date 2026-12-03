import React from 'react';
import { Accordion as SemanticAccordion, Icon } from 'semantic-ui-react';

import AccordionContent from './AccordionContent';
import { useHistory } from 'react-router-dom';
import {
  getDepth,
  getItemUrl,
  groupItemsByParent,
  getChildren,
} from './helpers';
import { useDescendants } from './View';

const Accordion = (props) => {
  const { items = [], curent_location, activeMenu, data = {} } = props;
  const [currentIndex, setIndex] = React.useState(activeMenu ?? -1);
  const history = useHistory();
  const { types = [] } = data;
  // With a depth greater than 0 all levels are already part of `items` and are
  // rendered as a flat list, so no children are needed.
  const isFlat = getDepth(data) > 0;

  // One `@search` for the whole subtree replaces the previous one request per
  // item (`getContent` per top level entry, plus one per child).
  const subtree = useDescendants(isFlat ? null : data?.root_path, 1);
  const childrenByParent = React.useMemo(
    () => (isFlat ? new Map() : groupItemsByParent(subtree, data?.root_path)),
    [isFlat, subtree, data?.root_path],
  );

  React.useEffect(() => {
    setIndex(activeMenu ?? -1);
  }, [activeMenu]);

  const handleClick = (e, item) => {
    const itemUrl = getItemUrl(item);
    if (itemUrl) {
      history.push(itemUrl);
    }
  };

  const handleIconClick = (e, index, hasChildren) => {
    e.stopPropagation();
    if (!hasChildren) return;
    const newIndex = currentIndex === index ? -1 : index;
    setIndex(newIndex);
  };

  return (
    <>
      <div className="context-navigation-header">{data?.title}</div>
      {items.map((item, index) => {
        const { id } = item;
        const itemUrl = getItemUrl(item);
        const childItems = getChildren(childrenByParent, itemUrl);
        const filteredChildren = childItems.filter((child) =>
          types.length ? types.includes(child['@type']) : child,
        );
        const hasChildren = filteredChildren?.length > 0;
        const active = currentIndex === index && hasChildren;
        const isActiveTitle = activeMenu === index;

        return (
          <SemanticAccordion
            id={id}
            key={itemUrl || id || index}
            className="secondary"
          >
            <SemanticAccordion.Title
              role="button"
              tabIndex={0}
              active={isActiveTitle}
              aria-expanded={hasChildren ? active : false}
              index={index}
              onClick={(e) => {
                handleClick(e, item);
              }}
              onKeyDown={(e) => {
                if (e.keyCode === 13 || e.keyCode === 32) {
                  e.preventDefault();
                  handleClick(e, item);
                }
              }}
            >
              <span className="item-title">{item.title}</span>
              {hasChildren && (
                <>
                  {active ? (
                    <Icon
                      className="ri-arrow-up-s-line"
                      onClick={(e) => {
                        handleIconClick(e, index, hasChildren);
                      }}
                    />
                  ) : (
                    <Icon
                      className="ri-arrow-down-s-line"
                      onClick={(e) => {
                        handleIconClick(e, index, hasChildren);
                      }}
                    />
                  )}
                </>
              )}
            </SemanticAccordion.Title>
            {hasChildren && (
              <SemanticAccordion.Content active={active}>
                <AccordionContent
                  curent_location={curent_location}
                  main={{
                    title: item.title,
                    href: item['@id'],
                    url: itemUrl,
                  }}
                  items={filteredChildren}
                  data={data}
                />
              </SemanticAccordion.Content>
            )}
          </SemanticAccordion>
        );
      })}
    </>
  );
};

export default Accordion;
