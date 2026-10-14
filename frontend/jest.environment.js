const JSDOMEnvironment = require('jest-environment-jsdom').default;

class CustomJSDOMEnv extends JSDOMEnvironment {
  async setup() {
    await super.setup();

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
