import moment from 'moment';
import {scheduleNotificationAsync, cancelScheduledNotificationAsync} from 'expo-notifications';
import Settings from '../screens/reminders/Settings';

jest.mock('expo-notifications', () => ({
    scheduleNotificationAsync: jest.fn(async ({identifier}) => identifier),
    cancelScheduledNotificationAsync: jest.fn(async () => {}),
    getPermissionsAsync: jest.fn(async () => ({status: 'granted'})),
    requestPermissionsAsync: jest.fn(async () => ({status: 'granted'})),
}));
jest.mock('expo-device', () => ({isDevice: false}));

// expo-notifications shows a notification immediately if its trigger has no known type
const SCHEDULED_TRIGGER_TYPES = ['daily', 'weekly'];

describe('Daily Reminder settings', () => {
    let settings;

    beforeEach(() => {
        jest.useRealTimers();
        jest.clearAllMocks();
        settings = new Settings({});
        settings.state = {...settings.state, notificationTime: moment({hour: 17, minute: 0})};
        // Not mounted, so apply state updates directly
        settings.setState = (update, callback) => {
            settings.state = {...settings.state, ...update};
            if (callback) callback();
        };
    });

    function scheduledTriggers() {
        return scheduleNotificationAsync.mock.calls.map(([request]) => request.trigger);
    }

    it('schedules only a daily reminder at the chosen time when switched on', async () => {
        settings.enableNotificationType(true, 'daily');
        await new Promise(resolve => setImmediate(resolve));

        expect(scheduledTriggers()).toEqual([{type: 'daily', hour: 17, minute: 0, repeats: true}]);
    });

    it('never schedules an immediate notification when switched off and on repeatedly', async () => {
        for (let i = 0; i < 3; i++) {
            settings.enableNotificationType(false, 'daily');
            settings.enableNotificationType(true, 'daily');
        }
        await new Promise(resolve => setImmediate(resolve));

        expect(cancelScheduledNotificationAsync).toHaveBeenCalled();
        for (const trigger of scheduledTriggers()) {
            expect(SCHEDULED_TRIGGER_TYPES).toContain(trigger?.type);
        }
    });

    it('reschedules the daily reminder at the new time when the time is changed', async () => {
        settings.handleDatePicked(new Date(2026, 9, 29, 8, 30));
        await new Promise(resolve => setImmediate(resolve));

        expect(scheduledTriggers()).toEqual([{type: 'daily', hour: 8, minute: 30, repeats: true}]);
    });

    it('does not schedule anything when the time is changed with the reminder off', async () => {
        settings.state.dailyNotification = false;
        settings.handleDatePicked(new Date(2026, 9, 29, 8, 30));
        await new Promise(resolve => setImmediate(resolve));

        expect(scheduleNotificationAsync).not.toHaveBeenCalled();
    });
});
