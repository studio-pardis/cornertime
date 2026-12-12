import * as React from 'react';
import { Report, Event } from '../models';
import { formatDuration } from '../time';
import { serializeReport } from '../serialization';


function formatEventMessage(event: Event) {
    switch (event.eventType) {
        case 'getReady':
            return `Preparation started.`;

        case 'start':
            return `Punishment started.`;

        case 'scold':
            return `Scolded for moving.`;

        case 'encourage':
            return `Encouragement given.`;

        case 'penalize':
            return `Penalized for moving. Time added: ${formatDuration(event.adjustment)}`;

        case 'end':
            return `Punishment finished.`;

        case 'abort':
            return `Session voluntarily ended.`;

        default:
            return `Unknown event type!`;
    }
}


interface ReportCardProps {
    report: Report;
    showMessage?: boolean;
}


interface ReportCardState {
    abortReason: string;
}


export default class ReportCard extends React.Component<ReportCardProps, ReportCardState> {
    state: ReportCardState = {
        abortReason: this.props.report.abortReason ?? '',
    };

    private getEffectiveReport(): Report {
        const report = { ...this.props.report };

        if (this.props.showMessage && report.outcome === 'aborted') {
            const reason = this.state.abortReason.trim();

            if (reason) {
                report.abortReason = reason;
            } else {
                delete report.abortReason;
            }
        }

        return report;
    }

    render() {
        const report = this.getEffectiveReport();
        const isAborted = report.outcome === 'aborted';

        return (
            <div className="container my-4">
                {this.props.showMessage ? (
                    <div className="jumbotron">
                        <h1 className="display-3">
                            {isAborted
                                ? 'Your session has ended.'
                                : 'Your punishment is over.'}
                        </h1>

                        <p className="lead">
                            {isAborted
                                ? 'You have voluntarily ended this session.'
                                : "I hope you have learned your lesson. If not, I'll be seeing you again!"}
                        </p>

                        <a href="/" className="btn btn-primary btn-block btn-lg">
                            {isAborted
                                ? 'Return to home'
                                : 'I did not Learn My Lesson! I need another punishment.'}
                        </a>
                    </div>
                ) : null}

                <h2 className="my-3">Punishment report</h2>

                <table className="table">
                    <tbody>
                        {report.outcome !== undefined && (
                            <tr>
                                <td>Session status:</td>
                                <td>
                                    {isAborted
                                        ? 'Voluntarily ended'
                                        : 'Completed'}
                                </td>
                            </tr>
                        )}

                        <tr>
                            <td>Name:</td>
                            <td>{report.name}</td>
                        </tr>

                        <tr>
                            <td>Punishment title:</td>
                            <td>{report.presetTitle}</td>
                        </tr>

                        {report.reason && (
                            <tr>
                                <td>Reason:</td>
                                <td>{report.reason}</td>
                            </tr>
                        )}

                        <tr>
                            <td>Started at:</td>
                            <td>{report.startedAt}</td>
                        </tr>

                        <tr>
                            <td>Initial duration:</td>
                            <td>{formatDuration(report.initialDuration)}</td>
                        </tr>

                        <tr>
                            <td>
                                {report.elapsedDuration !== undefined
                                    ? 'Scheduled total duration:'
                                    : 'Total duration:'}
                            </td>
                            <td>{formatDuration(report.totalDuration)}</td>
                        </tr>

                        {report.elapsedDuration !== undefined && (
                            <tr>
                                <td>Elapsed duration:</td>
                                <td>{formatDuration(report.elapsedDuration)}</td>
                            </tr>
                        )}

                        <tr>
                            <td>Number of movement violations:</td>
                            <td>{report.violations}</td>
                        </tr>

                        {!this.props.showMessage && isAborted && report.abortReason && (
                            <tr>
                                <td>Reason for ending:</td>
                                <td>{report.abortReason}</td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {this.props.showMessage && isAborted && (
                    <div className="form-group my-4">
                        <label htmlFor="abortReason">
                            Reason for ending the session (optional)
                        </label>

                        <textarea
                            id="abortReason"
                            className="form-control"
                            rows={3}
                            value={this.state.abortReason}
                            onChange={event => this.setState({
                                abortReason: event.target.value,
                            })}
                            placeholder="You may provide a reason for ending this session..."
                            aria-describedby="abortReasonHelp"
                        />

                        <small
                            id="abortReasonHelp"
                            className="form-text text-muted"
                        >
                            If provided, this reason will be included in the encoded report.
                        </small>
                    </div>
                )}

                <h3 className="my-3">Session events</h3>

                <table className="table my-4">
                    <thead>
                        <tr>
                            <th className="text-right">Time</th>
                            <th>Event</th>
                        </tr>
                    </thead>
                    <tbody>
                        {report.events.map((event, index) => (
                            <tr key={`${event.time}-${index}`}>
                                <td className="text-right">
                                    {event.time < 0
                                        ? `-${formatDuration(Math.abs(event.time))}`
                                        : formatDuration(event.time)}
                                </td>
                                <td>{formatEventMessage(event)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <details className="my-4">
                    <summary>Report data (JSON)</summary>

                    <p className="text-muted mt-3">
                        This is the complete data contained in the encoded report.
                    </p>

                    <pre className="mt-3">
                        {JSON.stringify(report, null, 2)}
                    </pre>
                </details>

                {this.props.showMessage ? (
                    <div>
                        <p className="my-4">
                            <small>
                                You may share this encoded report with the person
                                who assigned the punishment. Sharing your report
                                is entirely voluntary. You can review all the
                                information it contains in the Report data (JSON)
                                section above.
                            </small>
                        </p>

                        <pre>{serializeReport(report)}</pre>
                    </div>
                ) : null}
            </div>
        );
    }
}
