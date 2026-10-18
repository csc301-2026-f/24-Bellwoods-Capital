// Run with: node tests/pushTokenLifecycle.check.cjs
// Exercise provider methods without loading native UI dependencies.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const parser = require('@babel/parser');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../contexts/Networking.js'), 'utf8');
const ast = parser.parse(source, {sourceType: 'module', plugins: ['jsx']});
const provider = ast.program.body.find(node =>
    node.declaration?.id?.name === 'NetworkContextProvider').declaration;
const names = new Set(['state', 'expoPushToken', 'pushRegistration', 'pushSession',
    'pushTokenListener', 'pushRetryTimer', 'pendingPushTokens', 'stopPushTokenUpdates',
    'registerPushToken', 'syncPushToken', 'signOut', 'componentWillUnmount', 'controller',
    'authVersion', 'pushStorageKey', 'persistPushTokens', 'signIn', 'loadToken']);
const fields = provider.body.body.filter(node => names.has(node.key.name))
    .map(node => source.slice(node.start, node.end)).join('\n');

function setup(storage = new Map()) {
    const calls = [], timers = new Map();
    let listener, removed = 0, nextTimer = 0;
    const options = {token: 'ExpoPushToken[one]', failure: null, cleanupFailure: null};
    const helperSource = fs.readFileSync(path.join(__dirname, '../contexts/networkingHelpers/notifications.js'), 'utf8');
    const transientCheck = helperSource.slice(helperSource.indexOf('export function isTransientPushError'), helperSource.indexOf('async function withPushTimeout')).replace('export ', '');
    const context = vm.createContext({
        Set, Promise, TypeError, AbortController,
        console: {warn() {}, log() {}},
        Alert: {alert: () => calls.push(['warning'])},
        AsyncStorage: {getItem: async key => storage.get(key) || null,
            setItem: async (key, value) => storage.set(key, value)},
        url: 'http://example.test',
        fetch: async endpoint => ({json: async () => endpoint.includes('is_active') ? {active: true} : {token: 'auth'}}),
        setTimeout: (callback, delay) => {
            const id = ++nextTimer;
            timers.set(id, {callback, delay});
            return id;
        },
        clearTimeout: id => timers.delete(id),
        Notifications: {addPushTokenListener: callback => {
            listener = callback;
            return {remove: () => {removed++;}};
        }},
        getExpoPushTokenAsync: async native => {
            calls.push(['get', native]);
            return options.token;
        },
        registerNotificationToken: async (token, auth) => {
            calls.push(['register', token, auth]);
            if (options.failure) throw options.failure;
        },
        unregisterNotificationToken: async (token, auth) => {
            calls.push(['unregister', token, auth]);
            if (options.cleanupFailure) throw options.cleanupFailure;
        },
        unregisterNotificationTokenWithRetry: async (token, auth) => {
            calls.push(['unregister', token, auth]);
            if (options.cleanupFailure) throw options.cleanupFailure;
        },
    });
    vm.runInContext(transientCheck, context);
    vm.runInContext(`class Provider {${fields}}; globalThis.Provider = Provider;`, context);
    const instance = new context.Provider();
    instance.state.token = 'auth';
    instance.state.username = 'localtester';
    instance.setState = update => Object.assign(instance.state, update);
    instance.removeToken = async () => calls.push(['clear']);
    return {instance, calls, timers, options, storage, emit: token => listener(token),
        removed: () => removed,
        retry: async () => {
            const [id, timer] = timers.entries().next().value;
            timers.delete(id);
            timer.callback();
            await instance.pushRegistration;
        }};
}

(async () => {
    let test = setup();
    await test.instance.registerPushToken('auth');
    test.options.token = 'ExpoPushToken[two]';
    const native = {type: 'android', data: 'native-token'};
    test.emit(native);
    await test.instance.pushRegistration;
    assert.ok(test.calls.some(call => call[0] === 'get' && call[1] === native));
    assert.deepEqual(test.calls.filter(call => call[0] !== 'get'), [
        ['register', 'ExpoPushToken[one]', 'auth'],
        ['register', 'ExpoPushToken[two]', 'auth'],
        ['unregister', 'ExpoPushToken[one]', 'auth'],
    ]);
    await test.instance.signOut();
    assert.equal(test.removed(), 1);
    assert.deepEqual(test.calls.slice(-2), [['unregister', 'ExpoPushToken[two]', 'auth'], ['clear']]);

    test = setup();
    test.options.failure = Object.assign(new Error('unavailable'), {status: 503});
    await test.instance.registerPushToken('auth');
    assert.equal([...test.timers.values()][0].delay, 2000);
    await test.retry();
    assert.equal([...test.timers.values()][0].delay, 5000);
    await test.retry();
    assert.equal(test.timers.size, 0);
    assert.equal(test.calls.filter(call => call[0] === 'register').length, 3);

    for (const status of [400, 401, 403]) {
        test = setup();
        test.options.failure = Object.assign(new Error('rejected'), {status});
        await test.instance.registerPushToken('auth');
        assert.equal(test.timers.size, 0);
    }
    test = setup();
    test.options.failure = new TypeError('offline');
    await test.instance.registerPushToken('auth');
    test.options.failure = null;
    await test.retry();
    assert.equal(test.timers.size, 0);

    for (const cleanup of ['signOut', 'componentWillUnmount']) {
        test = setup();
        test.options.failure = new TypeError('offline');
        await test.instance.registerPushToken('auth');
        const queuedRetry = [...test.timers.values()][0].callback;
        await test.instance[cleanup]();
        assert.equal(test.timers.size, 0);
        assert.equal(test.removed(), 1);
        const count = test.calls.length;
        queuedRetry();
        test.emit(native);
        await test.instance.pushRegistration;
        assert.equal(test.calls.length, count);
    }
    test = setup();
    const registering = test.instance.registerPushToken('auth');
    await test.instance.signOut();
    await registering;
    assert.equal(test.calls.filter(call => call[0] === 'register').length, 0);
    // A delayed profile response cannot restart registration after logout.
    test = setup();
    let releaseProfile, profileStarted;
    const ready = new Promise(resolve => {profileStarted = resolve;});
    test.instance.setToken = test.instance.checkIfAdmin = async () => {};
    test.instance.getUserMeta = () => {profileStarted(); return new Promise(resolve => {releaseProfile = resolve;});};
    test.instance.displayNoConnectionAlert = error => {throw error;};
    const signingIn = test.instance.signIn('localtester', 'test-only');
    await ready;
    await test.instance.signOut();
    const afterLogout = test.calls.length;
    releaseProfile();
    await signingIn;
    assert.equal(test.calls.length, afterLogout);
    assert.equal(test.instance.state.token, null);
    assert.equal(test.instance.pushSession, null);

    // Failed logout cleanup survives a process restart and cleans old tokens later.
    test = setup();
    await test.instance.registerPushToken('auth');
    test.options.cleanupFailure = new TypeError('offline');
    await test.instance.signOut();
    assert.equal(test.instance.state.token, null);
    assert.ok(test.calls.some(call => call[0] === 'warning'));
    assert.ok(test.storage.get('push-tokens:localtester').includes('ExpoPushToken[one]'));
    const saved = test.storage;
    test = setup(saved);
    test.options.token = 'ExpoPushToken[new]';
    await test.instance.registerPushToken('auth');
    assert.ok(test.calls.some(call => call[0] === 'unregister' && call[1] === 'ExpoPushToken[one]'));
    assert.deepEqual(JSON.parse(saved.get('push-tokens:localtester')), ['ExpoPushToken[new]']);

    // A different account cannot consume another account's pending cleanup.
    saved.set('push-tokens:other', JSON.stringify(['ExpoPushToken[other]']));
    await test.instance.signOut();
    assert.deepEqual(JSON.parse(saved.get('push-tokens:other')), ['ExpoPushToken[other]']);
    console.log('Passed: rotation, native-token conversion, retry limits/recovery, permanent errors, logout/unmount cancellation, delayed-login race, durable cleanup and account isolation.');
})().catch(error => {console.error(error); process.exitCode = 1;});
