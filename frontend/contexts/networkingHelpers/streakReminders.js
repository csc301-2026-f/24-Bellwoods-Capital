import url from "./BackendURL";

// The device's IANA timezone, e.g. "America/Toronto", or undefined if it isn't available.
export function getDeviceTimezone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    } catch {
        return undefined;
    }
}

// Streak reminders are sent at the user's alert time in their saved timezone, so keep it
// in sync with the device. Failures are only logged: the backend keeps the last saved timezone.
export async function syncStreakReminderTimezone(userToken) {
    const timezone = getDeviceTimezone();
    if (!timezone) {
        return;
    }

    try {
        const response = await fetch(`${url}/api/auth/set_streak_reminder_settings/`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: 'Token ' + userToken,
            },
            body: JSON.stringify({timezone}),
        });
        if (!response.ok) {
            console.warn(`Saving streak reminder timezone failed (HTTP ${response.status}).`);
        }
    } catch (error) {
        console.warn('Saving streak reminder timezone failed:', error?.message ?? 'Unknown error');
    }
}
