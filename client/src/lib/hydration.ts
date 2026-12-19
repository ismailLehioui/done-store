/**
 * Set once the app has hydrated in the browser. After that, client-side
 * navigations can read localStorage during render without a hydration mismatch.
 */
let hydrated = false;

export const markAppHydrated = () => {
  hydrated = true;
};

export const isAppHydrated = () => hydrated;
