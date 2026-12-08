import PunishmentStateMachine from '../state';
import * as React from 'react';

interface WelcomeScreenProps {
    fsm: PunishmentStateMachine;
    onCustom(): void;
    onPreset(): void;
    onReport(): void;
}
export default class WelcomeScreen extends React.Component<WelcomeScreenProps, {}> {

    render() {
        return (
            <div className="container my-4">

                <div className="text-center mb-4">
                    <h1 className="display-4 font-weight-bold">Corner Time</h1>
                    <p className="lead text-muted">
                        Configure, carry out and review your sessions
                    </p>
                </div>

                <div className="row">

                    <div className="col-md-6 mb-3">
                        <button
                            className="btn btn-outline-primary btn-lg btn-block h-100 py-4"
                            onClick={this.props.onCustom}
                        >
                            Create a Custom Punishment
                        </button>
                    </div>

                    <div className="col-md-6 mb-3">
                        <button
                            className="btn btn-outline-primary btn-lg btn-block h-100 py-4"
                            onClick={this.props.onPreset}
                        >
                            I Have a Custom Punishment
                        </button>
                    </div>

                    <div className="col-md-6 mb-3">
                        <button
                            className="btn btn-outline-primary btn-lg btn-block h-100 py-4"
                            onClick={this.props.onReport}
                        >
                            View a Punishment Report
                        </button>
                    </div>

                    <div className="col-md-6 mb-3">
                        <button
                            className="btn btn-outline-secondary btn-lg btn-block h-100 py-4"
                            disabled
                            title="Coming soon"
                        >
                            Presets (Coming Soon)
                        </button>
                    </div>

                </div>


                <p className="text-muted text-center mt-4">
                    <small>
                        Position your webcam 2–3 meters away.
                        Make sure your computer does not go to sleep.
                    </small>
                </p>

                <p className="text-center">
                    <small>
                        <a
                            href="https://github.com/studio-pardis/cornertime"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Source Code
                        </a>
                    </small>
                </p>

            </div>
        );
    }
}
