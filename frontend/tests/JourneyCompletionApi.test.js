import {NetworkContextProvider} from '../contexts/Networking';

jest.mock('expo-notifications', () => ({}));
jest.mock('../contexts/networkingHelpers/notifications', () => ({}));

const response = (body, ok = true) => ({ok, json: jest.fn().mockResolvedValue(body)});

describe('journey completion confirmation', () => {
    const originalFetch = global.fetch;
    let provider;
    beforeEach(() => {
        provider = new NetworkContextProvider({});
        provider.state.token = 'test-token';
        provider.displayNoConnectionAlert = jest.fn();
        global.fetch = jest.fn();
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });
    afterEach(() => {
        global.fetch = originalFetch;
        jest.restoreAllMocks();
    });
    const complete = () => provider.completeQuest(12, 3, 'answer', 5, 5, 'feedback');

    it('carries the final-quest confirmation from the existing check to the caller', async () => {
        global.fetch.mockResolvedValueOnce(response({Success: 'Success'}))
            .mockResolvedValueOnce(response({response: 'true'}));
        await expect(complete()).resolves.toEqual({Success: 'Success', journeyCompleted: true});
        expect(global.fetch).toHaveBeenCalledTimes(2);
        expect(global.fetch.mock.calls[1][0]).toContain('/checkCompleteJourney/12/');
    });

    it.each(['false', 'Failure', undefined])('does not celebrate a non-confirming result: %s', async value => {
        global.fetch.mockResolvedValueOnce(response({Success: 'Success'}))
            .mockResolvedValueOnce(response({response: value}));
        await expect(complete()).resolves.toMatchObject({Success: 'Success', journeyCompleted: false});
    });

    it.each([response({Success: 'Success'}, false), response({Success: 'Failure'})])('does not check journey progress after a failed quest response', async failed => {
        global.fetch.mockResolvedValueOnce(failed);
        await expect(complete()).resolves.toBeNull();
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it('rejects an HTTP error even when its body claims the journey is complete', async () => {
        global.fetch.mockResolvedValueOnce(response({Success: 'Success'}))
            .mockResolvedValueOnce(response({response: 'true'}, false));
        await expect(complete()).resolves.toMatchObject({journeyCompleted: false});
    });

    it('preserves quest success if the subsequent completion check is unavailable', async () => {
        global.fetch.mockResolvedValueOnce(response({Success: 'Success'}))
            .mockRejectedValueOnce(new Error('offline'));
        await expect(complete()).resolves.toMatchObject({Success: 'Success', journeyCompleted: false});
    });

    it('does not check or celebrate a standalone quest', async () => {
        global.fetch.mockResolvedValueOnce(response({Success: 'Success'}));
        await expect(provider.completeQuest('FeaturedQuests', 3)).resolves.toEqual({Success: 'Success'});
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });
});
