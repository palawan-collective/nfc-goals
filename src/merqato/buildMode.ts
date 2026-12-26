/**
 * Sample-only switch.
 *
 * false: pages run on the API and database, with accounts. A page opened with `?demo=1` shows
 * the Cayo Coco sample instead, saved only in the visitor's browser.
 * true: every page runs on that browser sample and the API is never called.
 */
export const BUILD_OPEN_ACCESS = false;
