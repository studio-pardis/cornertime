import * as React from 'react';
import PunishmentStateMachine from '../state';
import getSettings from '../settings';
import { create } from 'diffyjs';
import WelcomeScreen from './WelcomeScreen';
import PunishmentSetup from './PunishmentSetup';
import PunishmentLoader from './PunishmentLoader';
import ReportCard from './ReportCard';
import ReportViewer from './ReportViewer';

import 'bootstrap/dist/css/bootstrap.css';
import { formatDuration } from '../time';


const MOTION_MAX = 255;
type SetupScreen = 'default' | 'custom' | 'report' | 'preset';

interface AppState {
    setupScreen: SetupScreen;
    webcamStream: MediaStream | null;
    motionHistory: number[];
}


class App extends React.Component<{}, AppState> {
    fsm = new PunishmentStateMachine();
    settings = getSettings();
    diffy: any;
    private recentMotion: Array<{ time: number; magnitude: number }> = [];
    private lastGraphUpdate = 0;

    state: AppState = {
        setupScreen: 'default',
        webcamStream: null,
        motionHistory: [],
    };

    componentDidMount() {
        this.fsm.addListener(this.handleFsmUpdate);

        // Debug globals
        if (typeof window !== 'undefined') {
            const anyWindow: any = window;
            anyWindow.cornertime = anyWindow.cornertime || {};
            anyWindow.cornertime.fsm = this.fsm;
        }

        if (process.env.NODE_ENV !== 'test') {
            this.diffy = create({
                ...this.settings.diffy,
                onFrame: matrix => this.handleMotionUpdate(matrix),
            });
        }
    }

    componentWillUnmount() {
        this.fsm.removeListener(this.handleFsmUpdate);
    }

    render() {
        const fsm = this.fsm;

        switch (fsm.state) {
            case 'waiting':
                switch (this.state.setupScreen) {
                    case 'custom':
                        return (
                            <PunishmentSetup
                                fsm={fsm}
                                onBack={this.returnToWelcomeScreen}
                                webcamStream={this.state.webcamStream}
                                motionHistory={this.state.motionHistory}
                            />
                        );
                    case 'preset':
                        return (
                            <PunishmentLoader
                                fsm={fsm}
                                onBack={this.returnToWelcomeScreen}
                                webcamStream={this.state.webcamStream}
                                motionHistory={this.state.motionHistory}
                            />
                        );
                    case 'report':
                        return <ReportViewer onBack={this.returnToWelcomeScreen} />;
                    default:
                        return (
                            <WelcomeScreen
                                fsm={fsm}
                                onCustom={this.setUpCustom}
                                onPreset={this.loadPreset}
                                onReport={this.viewReport}
                            />);
                }

            case 'preparation':
                return (
                    <h1 className="display-2 my-5 text-center">
                        The punishment will start in {formatDuration(-fsm.currentTime)}.
                    </h1>
                );

            case 'punishment':
            case 'cooldown':
                return (
                    <div className="text-center">
                        <h1 className="display-1 my-5">
                            {formatDuration(fsm.timeLeft)}
                        </h1>

                        <button
                            type="button"
                            className="btn btn-danger btn-lg"
                            onClick={() => fsm.abort()}
                        >
                            STOP
                        </button>
                    </div>
                );
            case 'finished':
                return <ReportCard report={fsm.report()} showMessage={true} />;

            default:
                return null;
        }
    }

    setUpCustom = () => this.setState({ setupScreen: 'custom' });
    viewReport = () => this.setState({ setupScreen: 'report' });
    loadPreset = () => this.setState({ setupScreen: 'preset' });
    returnToWelcomeScreen = () => this.setState({ setupScreen: 'default' });

    handleFsmUpdate = () => {
        this.forceUpdate();
    }

    handleMotionUpdate = (matrix: number[][]) => {
        // Diffy attaches its stream asynchronously. Share it with the preview once.
        if (this.diffy && this.diffy.videoEl && this.diffy.videoEl.srcObject &&
            this.state.webcamStream !== this.diffy.videoEl.srcObject) {
            this.setState({ webcamStream: this.diffy.videoEl.srcObject as MediaStream });
        }

        // matrix elements seem to be 0–255 with 255 meaning "no movement", 0 meaning "chaos"
        // we turn it into a a single number 0.0–1.0 by taking busiest cell
        const minValue = Math.min(...matrix.map(row => Math.min(...row)));
        const magnitude = (MOTION_MAX - minValue) / MOTION_MAX;
        this.fsm.handleMotionUpdate(magnitude);

        // A rolling one-second sum for visual calibration only.
        // The state machine keeps its original, separate per-tick calculation.
        const now = Date.now();
        this.recentMotion.push({ time: now, magnitude });
        while (this.recentMotion.length && this.recentMotion[0].time < now - 1000) {
            this.recentMotion.shift();
        }
        if (
            now - this.lastGraphUpdate >= 120 &&
            (
                (
                    this.fsm.state === 'waiting' &&
                    (
                        this.state.setupScreen === 'custom' ||
                        this.state.setupScreen === 'preset'
                    )
                ) ||
                this.fsm.state === 'punishment' ||
                this.fsm.state === 'cooldown'
            )
        ) {
            this.lastGraphUpdate = now;
            const level = this.recentMotion.reduce((sum, frame) => sum + frame.magnitude, 0);
            this.setState(previous => ({
                motionHistory: previous.motionHistory.concat(level).slice(-80),
            }));
        }
    }
}

export default App;
