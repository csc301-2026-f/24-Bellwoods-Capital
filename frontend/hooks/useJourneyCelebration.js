import {useCallback, useEffect, useState} from 'react';

export default function useJourneyCelebration(route, navigation) {
    const [celebrating, setCelebrating] = useState(false);
    const confirmed = route.params?.journeyCompleted === true;
    const finish = useCallback(() => setCelebrating(false), []);

    useEffect(() => {
        if (!confirmed) return;
        // Consume the event in navigation state so back navigation, a remount,
        // or restoring this route cannot replay a completed journey.
        navigation.setParams({journeyCompleted: false});
        setCelebrating(true);
    }, [confirmed, navigation]);

    useEffect(() => navigation.addListener('blur', finish), [navigation, finish]);

    return {celebrating, finish};
}
