/**
 * Build-stage switch.
 *
 * While true, the app opens directly into the browser-local build workspace:
 * no sign-in screens, no live API calls, and changes persist in this browser
 * (localStorage). This only affects demo data. Turn it off before launch to
 * restore account sign-in and live workspaces.
 */
export const BUILD_OPEN_ACCESS = true;
