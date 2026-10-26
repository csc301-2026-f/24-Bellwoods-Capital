import {getDeviceTimezone, syncStreakReminderTimezone} from '../contexts/networkingHelpers/streakReminders';

jest.mock('../contexts/networkingHelpers/BackendURL', () => 'http://backend.test');

describe('syncing the device timezone for streak reminders', () => {
    const originalFetch = global.fetch;

    function mockTimezone(timeZone) {
        jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => ({resolvedOptions: () => ({timeZone})}));
    }

    beforeEach(() => {
        jest.useRealTimers();
        global.fetch = jest.fn().mockResolvedValue({ok: true, status: 200});
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        global.fetch = originalFetch;
        jest.restoreAllMocks();
    });

    it('sends the device timezone to the streak reminder settings endpoint', async () => {
        mockTimezone('Asia/Tokyo');
        await syncStreakReminderTimezone('user-auth');

        expect(global.fetch).toHaveBeenCalledTimes(1);
        const [endpoint, options] = global.fetch.mock.calls[0];
        expect(endpoint).toBe('http://backend.test/api/auth/set_streak_reminder_settings/');
        expect(options.method).toBe('POST');
        expect(options.headers.Authorization).toBe('Token user-auth');
        expect(JSON.parse(options.body)).toEqual({timezone: 'Asia/Tokyo'});
    });

    it('sends nothing when the timezone is unavailable', async () => {
        mockTimezone(undefined);
        await syncStreakReminderTimezone('user-auth');
        expect(global.fetch).not.toHaveBeenCalled();

        Intl.DateTimeFormat.mockImplementation(() => { throw new Error('Intl unavailable'); });
        expect(getDeviceTimezone()).toBeUndefined();
        await syncStreakReminderTimezone('user-auth');
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('logs instead of throwing when the request fails', async () => {
        mockTimezone('America/Toronto');
        global.fetch.mockResolvedValueOnce({ok: false, status: 400});
        await expect(syncStreakReminderTimezone('user-auth')).resolves.toBeUndefined();

        global.fetch.mockRejectedValueOnce(new TypeError('Network request failed'));
        await expect(syncStreakReminderTimezone('user-auth')).resolves.toBeUndefined();
        expect(console.warn).toHaveBeenCalledTimes(2);
    });
});
