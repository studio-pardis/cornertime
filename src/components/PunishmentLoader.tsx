import { deserializePreset } from '../serialization';
import PunishmentStateMachine from '../state';
import * as React from 'react';
import { isValidPreset } from '../validation';
import { Preset } from '../models';
import getSettings from '../settings';
import WebcamPreview from './WebcamPreview';

interface PunishmentLoaderProps {
    fsm: PunishmentStateMachine;
    webcamStream: MediaStream | null;
    motionHistory: number[];
    onBack(): void;
}

interface PunishmentLoaderState {
    preset: string;
    isValid: boolean;
    loadedPreset: Preset | null;
    errorMessage: string;
    recipientName: string;
    motionThreshold: number | null;
    calibrationNotes: string;
}

export default class PunishmentLoader extends React.Component<PunishmentLoaderProps, PunishmentLoaderState> {
    state: PunishmentLoaderState = {
        preset: '',
        isValid: false,
        loadedPreset: null,
        errorMessage: '',
        recipientName: '',
        motionThreshold: null,
        calibrationNotes: '',
    };

    render() {
        return (
            <div className="container-fluid my-4 px-4">
                <div className="punishment-setup-header sticky-top py-3 mb-4">
                    <div className="d-flex justify-content-between align-items-center flex-wrap">
                        <h2 className="mb-0">I Have a Custom Punishment</h2>

                        <button
                            className="btn btn-secondary"
                            onClick={this.props.onBack}
                        >
                            Back
                        </button>
                    </div>
                </div>

                <form className="form">
                    <div className="card">
                        <div className="card-body">
                            <strong className="d-block mb-3">
                                Load custom punishment
                            </strong>

                            <div className="form-group">
                                <label>Custom punishment:</label>
                                <textarea
                                    className="form-control text-monospace"
                                    rows={10}
                                    spellCheck={false}
                                    value={this.state.preset}
                                    onChange={this.onChange}
                                />
                                <small className="form-text text-muted">
                                    Paste your CORNERTIME CUSTOM PUNISHMENT code here.
                                </small>
                            </div>

                            {this.state.errorMessage && (
                                <div className="alert alert-danger" role="alert">
                                    {this.state.errorMessage}
                                </div>
                            )}

                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={this.loadPunishment}
                                disabled={!this.state.preset.trim()}
                            >
                                Load Punishment
                            </button>
                        </div>
                    </div>
                </form>

                {this.state.loadedPreset && (
                    <div className="row mt-4">
                        <div className="col-lg-6">
                            <div id="preparation" className="card h-100">
                                <div className="card-body">
                                    <strong className="d-block mb-3">
                                        Preparation
                                    </strong>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="form-group">
                                                <label>Title</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={this.state.loadedPreset.title}
                                                    readOnly
                                                />
                                            </div>
                                        </div>

                                        <div className="col-md-6">
                                            <div className="form-group">
                                                <label>From</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={this.state.loadedPreset.senderName?.trim() || 'Not specified'}
                                                    readOnly
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label>Reason</label>
                                        <textarea
                                            className="form-control"
                                            rows={3}
                                            value={this.state.loadedPreset.reason?.trim() || 'Not specified'}
                                            readOnly
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="recipientName">
                                            Recipient
                                        </label>
                                        <input
                                            id="recipientName"
                                            type="text"
                                            className="form-control"
                                            value={this.state.recipientName}
                                            onChange={(event) =>
                                                this.setState({
                                                    recipientName: event.currentTarget.value,
                                                })
                                            }
                                        />
                                        <small className="form-text text-muted">
                                            You can confirm or update the recipient's name before starting.
                                        </small>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="motionThreshold">
                                            Motion tolerance
                                        </label>
                                        <input
                                            id="motionThreshold"
                                            type="number"
                                            className="form-control"
                                            value={this.state.motionThreshold ?? ''}
                                            readOnly
                                        />
                                        <small className="form-text text-muted">
                                            Higher values allow more movement.
                                        </small>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="col-lg-6 mt-4 mt-lg-0">
                            <div id="webcam-calibration" className="card h-100">
                                <div className="card-body">
                                    <strong className="d-block mb-3">
                                        Webcam calibration
                                    </strong>

                                    {this.state.motionThreshold !== null && (
                                        <WebcamPreview
                                            webcamStream={this.props.webcamStream}
                                            motionHistory={this.props.motionHistory}
                                            motionThreshold={this.state.motionThreshold}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }
    
    start = (event: React.MouseEvent<HTMLButtonElement>) => {
        const fsm = this.props.fsm;

        fsm.loadPreset(this.loadPreset());
        fsm.getReady();
    }

    loadPreset() {
        return deserializePreset(this.state.preset);
    }

    loadPunishment = () => {
        try {
            const decodedPreset = this.loadPreset();

            if (!isValidPreset(decodedPreset)) {
                throw new Error('Invalid Custom Punishment configuration.');
            }

            const settings = getSettings();

            this.setState({
                isValid: true,
                loadedPreset: decodedPreset,
                errorMessage: '',
                recipientName: decodedPreset.name?.trim() || settings.name,
                motionThreshold: decodedPreset.motionThreshold ?? settings.threshold,
                calibrationNotes: '',
            });
        } catch (error) {
            this.setState({
                isValid: false,
                loadedPreset: null,
                errorMessage:
                    error instanceof Error
                        ? error.message
                        : 'Unable to load the Custom Punishment.',
                recipientName: '',
                motionThreshold: null,
                calibrationNotes: '',
            });
        }
    };

    onChange = (event: React.FormEvent<HTMLTextAreaElement>) => {
        this.setState({
            preset: event.currentTarget.value,
            isValid: false,
            loadedPreset: null,
            errorMessage: '',
            recipientName: '',
            motionThreshold: null,
            calibrationNotes: '',
        });
    }
}
