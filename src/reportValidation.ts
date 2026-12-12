export function getReportVersion(data: unknown): 1 | 2 | 3 {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        throw new TypeError('Invalid report content.');
    }

    if (!('reportVersion' in data)) {
        return 1;
    }

    if (data.reportVersion === 2) {
        return 2;
    }

    if (data.reportVersion === 3) {
        if (
            !('outcome' in data) ||
            (data.outcome !== 'completed' && data.outcome !== 'aborted')
        ) {
            throw new TypeError('Invalid session outcome.');
        }

        if (
            !('elapsedDuration' in data) ||
            typeof data.elapsedDuration !== 'number' ||
            !Number.isFinite(data.elapsedDuration) ||
            data.elapsedDuration < 0
        ) {
            throw new TypeError('Invalid elapsed duration.');
        }

        if ('abortReason' in data) {
            if (
                typeof data.abortReason !== 'string' ||
                data.outcome !== 'aborted'
            ) {
                throw new TypeError('Invalid abort reason.');
            }
        }

        return 3;
    }

    throw new TypeError('Unsupported report version.');
}
