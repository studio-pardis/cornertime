
import assert from 'assert';
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { Simulate } from 'react-dom/test-utils';
import { Report } from '../models';
import { formatDuration } from '../time';
import { deserializeReport } from '../serialization';
import ReportCard from './ReportCard';


describe('ReportCard', () => {
    let div: HTMLDivElement;

    const legacyReport: Report = {
        name: 'Jordan',
        presetTitle: 'Test Session',
        initialDuration: 180,
        totalDuration: 180,
        startedAt: '2026-12-12T12:00:00.000Z',
        events: [
            { eventType: 'getReady', time: -10, adjustment: 0 },
            { eventType: 'start', time: 0, adjustment: 0 },
            { eventType: 'end', time: 180, adjustment: 0 },
        ],
        violations: 0,
    };

    const completedReport: Report = {
        ...legacyReport,
        reportVersion: 3,
        outcome: 'completed',
        elapsedDuration: 180,
    };

    const abortedReport: Report = {
        ...legacyReport,
        reportVersion: 3,
        outcome: 'aborted',
        elapsedDuration: 95,
        events: [
            { eventType: 'getReady', time: -10, adjustment: 0 },
            { eventType: 'start', time: 0, adjustment: 0 },
            { eventType: 'abort', time: 95, adjustment: 0 },
        ],
    };

    beforeEach(() => {
        div = document.createElement('div');
        document.body.appendChild(div);
    });

    afterEach(() => {
        ReactDOM.unmountComponentAtNode(div);
        div.remove();
    });

    function renderReport(report: Report, showMessage = false) {
        ReactDOM.render(
            <ReportCard report={report} showMessage={showMessage} />,
            div
        );
    }

    function getEncodedReport(): Report {
        const elements = div.querySelectorAll('pre');
        const encoded = elements[elements.length - 1].textContent || '';

        return deserializeReport(encoded);
    }

    function getJsonReport(): Report {
        const element = div.querySelector('details pre');

        assert(element);

        return JSON.parse(element.textContent || '');
    }

    function changeAbortReason(value: string) {
        const textarea = div.querySelector<HTMLTextAreaElement>(
            '#abortReason'
        );

        assert(textarea);

        textarea.value = value;
        Simulate.change(textarea);
    }

    it('renders legacy V1 reports', () => {
        renderReport(legacyReport);

        const text = div.textContent || '';

        assert(text.includes('Jordan'));
        assert(text.includes('Test Session'));
        assert(text.includes('Total duration:'));
        assert(!text.includes('Session status:'));
        assert(!text.includes('Elapsed duration:'));
    });

    it('renders V2 reports', () => {
        renderReport({
            ...legacyReport,
            reportVersion: 2,
        });

        const text = div.textContent || '';

        assert(text.includes('Total duration:'));
        assert(!text.includes('Session status:'));
        assert(!text.includes('Elapsed duration:'));
    });

    it('renders completed V3 reports', () => {
        renderReport(completedReport, true);

        const text = div.textContent || '';

        assert(text.includes('Completed'));
        assert(text.includes('Your punishment is over.'));
        assert(text.includes('Scheduled total duration:'));
        assert(text.includes('Elapsed duration:'));
        assert.equal(div.querySelector('textarea'), null);
    });

    it('renders aborted V3 reports', () => {
        renderReport(abortedReport, true);

        const text = div.textContent || '';

        assert(text.includes('Voluntarily ended'));
        assert(text.includes('Your session has ended.'));
        assert(text.includes('Return to home'));
        assert(!text.includes('I need another punishment.'));
        assert(div.querySelector('#abortReason'));
    });

    it('displays zero elapsed duration', () => {
        renderReport({
            ...abortedReport,
            elapsedDuration: 0,
        });

        const rows = Array.from(div.querySelectorAll('tr'));

        const elapsedRow = rows.find(row =>
            (row.textContent || '').includes('Elapsed duration:')
        );

        assert(elapsedRow);
        assert.equal(
            elapsedRow.cells[1].textContent,
            formatDuration(0)
        );
    });

    it('keeps imported abort reasons read-only', () => {
        renderReport({
            ...abortedReport,
            abortReason: 'Physical discomfort',
        });

        const text = div.textContent || '';

        assert(text.includes('Reason for ending:'));
        assert(text.includes('Physical discomfort'));
        assert.equal(div.querySelector('textarea'), null);
        assert.equal(
            getJsonReport().abortReason,
            'Physical discomfort'
        );
    });

    it('updates the encoded report when adding an abort reason', () => {
        renderReport(abortedReport, true);

        changeAbortReason('  Physical discomfort  ');

        assert.equal(
            getEncodedReport().abortReason,
            'Physical discomfort'
        );
    });

    it('removes the abort reason when the field is cleared', () => {
        renderReport({
            ...abortedReport,
            abortReason: 'Physical discomfort',
        }, true);

        changeAbortReason('');

        assert.equal(
            'abortReason' in getEncodedReport(),
            false
        );
    });

    it('does not mutate the original report', () => {
        const original = {
            ...abortedReport,
            abortReason: 'Original reason',
        };

        renderReport(original, true);

        changeAbortReason('Updated reason');

        assert.equal(original.abortReason, 'Original reason');
        assert.equal(
            getEncodedReport().abortReason,
            'Updated reason'
        );
    });

    it('keeps JSON and encoded report data identical', () => {
        renderReport(abortedReport, true);

        assert.deepEqual(
            getJsonReport(),
            getEncodedReport()
        );

        changeAbortReason('Physical discomfort');

        assert.deepEqual(
            getJsonReport(),
            getEncodedReport()
        );

        changeAbortReason('');

        assert.deepEqual(
            getJsonReport(),
            getEncodedReport()
        );
    });

    it('displays preparation, start and abort events', () => {
        renderReport(abortedReport);

        const text = div.textContent || '';

        assert(text.includes('Preparation started.'));
        assert(text.includes('Punishment started.'));
        assert(text.includes('Session voluntarily ended.'));
        assert(text.includes(`-${formatDuration(10)}`));
    });

    it('keeps the JSON section collapsed by default', () => {
        renderReport(abortedReport, true);

        const details = div.querySelector('details');

        assert(details);
        assert.equal(details.open, false);
    });
});
