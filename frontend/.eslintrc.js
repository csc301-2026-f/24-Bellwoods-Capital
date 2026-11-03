// https://docs.expo.dev/guides/using-eslint/
module.exports = {
  extends: 'expo',
  ignorePatterns: ['/node_modules', '/.expo', '/temp_backend'],
  // React Native provides the browser timer/fetch globals (setTimeout, AbortController, ...).
  env: { browser: true, es2021: true, jest: true },
};
