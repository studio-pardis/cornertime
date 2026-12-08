import { Preset } from './models';

export function isValidPreset(value: any): value is Preset {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return false;
    }

    const validRange = (range: any, allowEqual: boolean = false): boolean =>
        range !== null &&
        typeof range === 'object' &&
        Number.isFinite(range.minimum) &&
        Number.isFinite(range.maximum) &&
        range.minimum >= 0 &&
        (allowEqual
            ? range.maximum >= range.minimum
            : range.maximum > range.minimum);

    const validV2Duration = (range: any): boolean =>
        Number.isInteger(range.minimum / 60) &&
        Number.isInteger(range.maximum / 60) &&
        range.minimum >= 60 &&
        range.maximum <= 86400;

    const phraseKeys = [
        'getReady',
        'start',
        'encourage',
        'scold',
        'penalize',
        'end',
    ];

    return (
        (value.name === undefined || typeof value.name === 'string') &&
        (value.reason === undefined || typeof value.reason === 'string') &&
        typeof value.title === 'string' &&
        validRange(            value.durationRange,
            value.durationMode === 'fixed' || value.durationMode === 'random'
        ) &&
        (
            value.durationMode === undefined ||
            (
                (value.durationMode === 'fixed' ||
                    value.durationMode === 'random') &&
                validV2Duration(value.durationRange) &&
                (
                    value.durationMode !== 'fixed' ||
                    value.durationRange.minimum === value.durationRange.maximum
                )
            )
        ) &&
        validRange(value.penaltyRange) && Array.isArray(value.penaltyProbabilities) &&
        value.penaltyProbabilities.length > 0 &&
        value.penaltyProbabilities.every(
            (p: any) => typeof p === 'number' &&
                Number.isFinite(p) && p >= 0 && p <= 1
        ) &&
        typeof value.encouragementProbability === 'number' &&
        Number.isFinite(value.encouragementProbability) &&
        value.encouragementProbability >= 0 &&
        value.encouragementProbability <= 1 &&
        (value.motionThreshold === undefined ||
            (typeof value.motionThreshold === 'number' &&
                Number.isFinite(value.motionThreshold) &&
                value.motionThreshold >= 0)) &&
        value.phrases !== null &&
        typeof value.phrases === 'object' &&
        phraseKeys.every(
            key => Array.isArray(value.phrases[key]) &&
                value.phrases[key].every(
                    (phrase: any) => typeof phrase === 'string'
                )
        )
    );
}
