// Journey picker search. A blank query matches every journey.
// A query matches the journey name or any tag, case-insensitive.

const tagsOf = (journey) => {
    const rawTags = journey && journey.tags;
    if (Array.isArray(rawTags)) {
        return rawTags;
    }
    if (typeof rawTags === "string") {
        return rawTags.split(",");
    }
    return [];
};

export const matchesJourneyQuery = (journey, query) => {
    const needle = String(query || "").trim().toLowerCase();
    if (!needle) {
        return true;
    }
    const name = String((journey && journey.name) || "").toLowerCase();
    if (name.includes(needle)) {
        return true;
    }
    return tagsOf(journey).some((tag) => String(tag).toLowerCase().includes(needle));
};

/**
 * Journeys to show in the filter list.
 * - query: substring of the name or a tag
 * - selectedOnly: limit the list to journeys whose id is in selectedIds
 * Selections themselves are not changed here.
 */
export const filterJourneyOptions = (journeys, {query = "", selectedIds, selectedOnly = false} = {}) => {
    const list = Array.isArray(journeys) ? journeys : [];
    const limitToSelected = selectedOnly && selectedIds && selectedIds.size > 0;
    return list.filter((journey) => {
        if (limitToSelected && !selectedIds.has(journey.id)) {
            return false;
        }
        return matchesJourneyQuery(journey, query);
    });
};
