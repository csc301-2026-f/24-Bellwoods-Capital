const JSDOMEnvironment = require('jest-environment-jsdom').default;

class CustomJSDOMEnv extends JSDOMEnvironment {
  async setup() {
    await super.setup();

    // jsdom doesn't provide setImmediate, but React Native's Jest setup
    // normally runs in a Node environment that does. Without it,
    // @testing-library/react-native's auto-cleanup falls back to
    // setTimeout(fn, 0), which never fires while fake timers are on, so
    // every afterEach hook times out.
    if (typeof this.global.setImmediate === 'undefined') {
      this.global.setImmediate = setImmediate;
      this.global.clearImmediate = clearImmediate;
    }

    // Optional: mock or extend FormData if needed
    if (typeof this.global.FormData === 'undefined') {
      this.global.FormData = class FormData {
        constructor() {
          this._data = {};
        }
        append(key, value) {
          this._data[key] = value;
        }
      };
    }
  }
}

module.exports = CustomJSDOMEnv;
