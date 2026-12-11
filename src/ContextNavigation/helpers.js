import { getBaseUrl, flattenToAppURL } from '@plone/volto/helpers/Url/Url';
import config from '@plone/volto/registry';

/**
 * Default number of extra levels fetched below `root_path`. `0` keeps the
 * classic behaviour: only the direct children of the root path are shown.
 * @constant {number}
 */
export const DEFAULT_DEPTH = 0;

/**
 * Remove the API/public URLs from an absolute `@id` so it can be compared with
 * an app relative path.
 * @function stripApiUrl
 * @param {string} path Path or absolute URL.
 * @returns {string} App relative path.
 */
export const stripApiUrl = (path = '') => {
  const { internalApiPath, apiPath, publicURL } = config?.settings || {};
  return [internalApiPath, apiPath, publicURL]
    .filter(Boolean)
    .reduce(
      (acc, prefix) =>
        acc.startsWith(prefix) ? acc.slice(prefix.length) || '/' : acc,
      path,
    );
};

/**
 * Remove the site prefix (the Plone site served under a subpath, eg `/marine`)
 * from a path. `root_path` coming from the block data is stored relative to the
 * site root, while the items fetched from the API are flattened with
 * `flattenToAppURL`, which prepends `settings.prefixPath`. Without stripping it
 * here the two can never be matched and the navigation renders empty.
 * @function stripAppPrefix
 * @param {string} path Path to strip the prefix from.
 * @returns {string} Path without the site prefix.
 */
export const stripAppPrefix = (path = '') => {
  const { prefixPath } = config?.settings || {};
  const stripped = stripApiUrl(path);
  if (!prefixPath || !stripped) return stripped;
  if (stripped === prefixPath) return '/';
  if (stripped.startsWith(`${prefixPath}/`)) {
    return stripped.slice(prefixPath.length) || '/';
  }
  return stripped;
};

/**
 * Normalize a path so it can be compared with another one: strip the API/portal
 * prefix, collapse duplicate slashes and drop the trailing slash.
 * @function normalizePath
 * @param {string} path Path to normalize.
 * @returns {string} Normalized, always leading-slash path.
 */
export const normalizePath = (path = '') => {
  // Volto's getBaseUrl expects a string; null values can come from incomplete
  // block data or API items and otherwise reach its internal `.replace()`.
  const normalized = stripAppPrefix(getBaseUrl(path || '/') || '/');
  const squashed = normalized.replace(/\/{2,}/g, '/');
  const withLeadingSlash = `/${squashed.replace(/^\/+/, '')}`;
  return withLeadingSlash === '/' ? '/' : withLeadingSlash.replace(/\/+$/, '');
};

/**
 * Read the depth from the block data. Values coming from the sidebar number
 * widget are strings, older blocks have no value at all.
 * @function getDepth
 * @param {Object} data Block data.
 * @returns {number} Depth, at least 0.
 */
export const getDepth = (data = {}) => {
  const depth = Number.parseInt(data?.depth, 10);
  return Number.isNaN(depth) || depth < DEFAULT_DEPTH ? DEFAULT_DEPTH : depth;
};

/**
 * Get the app URL of a navigation item.
 * @function getItemUrl
 * @param {Object} item Navigation item.
 * @returns {string} App relative URL.
 */
export const getItemUrl = (item) =>
  flattenToAppURL(item?.url || item?.['@id'] || '');

/**
 * Group the results of an `@search?path=...&path.depth=N` request by their
 * parent path, so the children of a folder can be looked up in O(1) without
 * an extra request per folder. Siblings keep the order they have in the folder.
 * @function groupItemsByParent
 * @param {Array} items Flat search results.
 * @param {string} rootPath Path every item has to be below.
 * @returns {Map<string, Array>} Normalized parent path -> ordered children.
 */
export const groupItemsByParent = (items = [], rootPath = '/') => {
  const root = normalizePath(rootPath);
  const byParent = new Map();

  items.forEach((item) => {
    const itemPath = normalizePath(item?.['@id'] || item?.url || '');
    if (!itemPath || itemPath === root) return;
    if (root !== '/' && !itemPath.startsWith(`${root}/`)) return;

    const parentPath = itemPath.slice(0, itemPath.lastIndexOf('/')) || '/';
    if (!byParent.has(parentPath)) byParent.set(parentPath, []);
    byParent.get(parentPath).push(item);
  });

  byParent.forEach((siblings) => {
    siblings.sort((a, b) => {
      const positionA = a.getObjPositionInParent;
      const positionB = b.getObjPositionInParent;
      if (typeof positionA === 'number' && typeof positionB === 'number') {
        return positionA - positionB;
      }
      return (a.title || '').localeCompare(b.title || '');
    });
  });

  return byParent;
};

/**
 * Read the ordered children of a path out of a map built by
 * `groupItemsByParent`.
 * @function getChildren
 * @param {Map<string, Array>} byParent Map built by `groupItemsByParent`.
 * @param {string} path Path of the parent folder.
 * @returns {Array} Ordered children, empty when there are none.
 */
export const getChildren = (byParent, path) =>
  byParent?.get(normalizePath(path)) || [];

/**
 * Flatten the results of an `@search?path=...&path.depth=N` request into a
 * depth-first ordered list, so a parent is always immediately followed by its
 * children. Siblings keep the order they have in the folder.
 * @function flattenDescendants
 * @param {Array} items Flat search results.
 * @param {string} rootPath Path every item has to be below.
 * @returns {Array} Flat, depth-first ordered items.
 */
export const flattenDescendants = (items = [], rootPath = '/') => {
  const root = normalizePath(rootPath);
  const byParent = groupItemsByParent(items, rootPath);

  const flat = [];
  const seen = new Set();
  const walk = (parentPath) => {
    (byParent.get(parentPath) || []).forEach((item) => {
      const itemPath = normalizePath(item?.['@id'] || item?.url || '');
      if (seen.has(itemPath)) return;
      seen.add(itemPath);
      flat.push(item);
      walk(itemPath);
    });
  };
  walk(root);

  return flat;
};
