export function getReportVersion(data: unknown): 1 | 2 {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        throw new TypeError('Invalid report content.');
    }

    if (!('reportVersion' in data)) {
        return 1;
    }

    if (data.reportVersion === 2) {
        return 2;
    }

    throw new TypeError('Unsupported report version.');
}
