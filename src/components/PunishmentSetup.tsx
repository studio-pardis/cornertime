import PunishmentStateMachine from "../state";
import * as React from "react";
import WebcamPreview from "./WebcamPreview";

import {
    TextField,
    SecondsField,
    MinutesField,
    ProbabilityField,
    MultiLineField,
} from "../forms";
import { serializePreset } from "../serialization";
import { isValidPreset } from "../validation";

interface PunishmentSetupProps {
    fsm: PunishmentStateMachine;
    onBack(): void;
    webcamStream: MediaStream | null;
    motionHistory: number[];
}

interface PunishmentSetupState {
    sharePunishment: boolean;
    anonymousSender: boolean;
    senderName: string;
    name: string;
    reason: string;
    title: string;
    motionThreshold: number;
    durationMode: "fixed" | "random";
    minimumDuration: number;
    maximumDuration: number;
    minimumPenalty: number;
    maximumPenalty: number;
    encouragementProbability: number;

    penaltyProbabilities: number[];
    rawPenaltyProbabilities: string;

    getReadyPhrases: string[];
    rawGetReadyPhrases: string;

    startPhrases: string[];
    rawStartPhrases: string;

    encouragePhrases: string[];
    rawEncouragePhrases: string;

    scoldPhrases: string[];
    rawScoldPhrases: string;

    penalizePhrases: string[];
    rawPenalizePhrases: string;

    endPhrases: string[];
    rawEndPhrases: string;
}

export default class PunishmentSetup extends React.Component<
    PunishmentSetupProps,
    PunishmentSetupState
> {
    private headerRef = React.createRef<HTMLDivElement>();

    constructor(props: PunishmentSetupProps) {
        super(props);

        const preset = props.fsm.preset;

        this.state = {
            sharePunishment: false,
            anonymousSender: false,
            senderName: "",
            name: preset.name ?? "",
            reason: preset.reason ?? "",
            title:
                preset.title === "Default Punishment"
                    ? "Custom Punishment"
                    : preset.title,
            motionThreshold:
                preset.motionThreshold === undefined
                    ? props.fsm.settings.threshold
                    : preset.motionThreshold,
            durationMode: preset.durationMode || "random",
            minimumDuration: preset.durationRange.minimum / 60,
            maximumDuration: preset.durationRange.maximum / 60,
            minimumPenalty: preset.penaltyRange.minimum,
            maximumPenalty: preset.penaltyRange.maximum,
            encouragementProbability: preset.encouragementProbability,
            penaltyProbabilities: preset.penaltyProbabilities,
            rawPenaltyProbabilities: preset.penaltyProbabilities
                .map((p) => "" + p)
                .join(" "),

            getReadyPhrases: preset.phrases.getReady,
            rawGetReadyPhrases: preset.phrases.getReady.join("\n"),

            startPhrases: preset.phrases.start,
            rawStartPhrases: preset.phrases.start.join("\n"),

            encouragePhrases: preset.phrases.encourage,
            rawEncouragePhrases: preset.phrases.encourage.join("\n"),

            scoldPhrases: preset.phrases.scold,
            rawScoldPhrases: preset.phrases.scold.join("\n"),

            penalizePhrases: preset.phrases.penalize,
            rawPenalizePhrases: preset.phrases.penalize.join("\n"),

            endPhrases: preset.phrases.end,
            rawEndPhrases: preset.phrases.end.join("\n"),
        };
    }

    render() {
        return (
            <div className="container-fluid my-4 px-4">
                <form onSubmit={this.start} className="form">
                    <div
                        ref={this.headerRef}
                        className="punishment-setup-header sticky-top py-3 mb-4"
                    >
                        {" "}
                        <div className="d-flex justify-content-between align-items-center flex-wrap">
                            <h2 className="mb-0">Design a Custom Punishment</h2>

                            <div className="d-flex align-items-center">
                                {" "}
                                <button
                                    type="button"
                                    className="btn btn-secondary mr-3"
                                    onClick={this.props.onBack}
                                >
                                    Back
                                </button>
                                {this.state.sharePunishment ? (
                                    <button
                                        type="button"
                                        className={`btn ${this.canSharePunishment ? "btn-primary" : "btn-secondary"}`}
                                        disabled={!this.canSharePunishment}
                                        onClick={this.copyPunishment}
                                    >
                                        Copy Custom Punishment
                                    </button>
                                ) : (
                                    <button type="submit" className="btn btn-primary">
                                        Start Punishment
                                    </button>
                                )}
                            </div>
                        </div>
                        <nav className="nav nav-pills flex-wrap mt-3">
                            <a
                                className="nav-link"
                                href="#session-details"
                                onClick={this.scrollToSection}
                            >
                                Session details
                            </a>

                            <a
                                className="nav-link"
                                href="#webcam-calibration"
                                onClick={this.scrollToSection}
                            >
                                Webcam calibration
                            </a>

                            <a
                                className="nav-link"
                                href="#duration-settings"
                                onClick={this.scrollToSection}
                            >
                                Duration settings
                            </a>

                            <a
                                className="nav-link"
                                href="#penalties-encouragement"
                                onClick={this.scrollToSection}
                            >
                                Penalties &amp; encouragement
                            </a>

                            <a
                                className="nav-link"
                                href="#voice-messages"
                                onClick={this.scrollToSection}
                            >
                                Voice messages
                            </a>

                            {this.state.sharePunishment && (
                                <a
                                    className="nav-link"
                                    href="#share-punishment"
                                    onClick={this.scrollToSection}
                                >
                                    Share custom punishment
                                </a>
                            )}
                        </nav>
                    </div>
                    <div className="row mt-4">
                        <div className="col-lg-6">
                            <div id="session-details" className="card h-100">
                                <div className="card-body">
                                    <strong className="d-block mb-3">Session details</strong>
                                    <div className="form-group">
                                        <div className="custom-control custom-checkbox">
                                            <input
                                                type="checkbox"
                                                className="custom-control-input"
                                                id="sharePunishment"
                                                name="sharePunishment"
                                                checked={this.state.sharePunishment}
                                                onChange={this.onChangeCheckbox}
                                            />
                                            <label
                                                className="custom-control-label"
                                                htmlFor="sharePunishment"
                                            >
                                                Create this punishment to share with someone
                                            </label>

                                            {this.state.sharePunishment && (
                                                <div className="form-group mt-3">
                                                    <div className="d-flex align-items-center mb-2">
                                                        <span className="mr-3">From</span>

                                                        <div className="custom-control custom-checkbox">
                                                            <input
                                                                type="checkbox"
                                                                className="custom-control-input"
                                                                id="anonymousSender"
                                                                name="anonymousSender"
                                                                checked={this.state.anonymousSender}
                                                                onChange={this.onChangeCheckbox}
                                                            />
                                                            <label
                                                                className="custom-control-label"
                                                                htmlFor="anonymousSender"
                                                            >
                                                                Anonymous
                                                            </label>
                                                        </div>
                                                    </div>

                                                    {!this.state.anonymousSender && (
                                                        <input
                                                            type="text"
                                                            className="form-control"
                                                            id="senderName"
                                                            name="senderName"
                                                            placeholder="Name or pseudonym"
                                                            value={this.state.senderName}
                                                            onChange={this.onChangeText}
                                                        />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <TextField
                                        name="title"
                                        label="Title of the custom punishment"
                                        helpText="This is the only field that will be disclosed to the receiver before punishment."
                                        value={this.state.title}
                                        onChange={this.onChangeText}
                                    />

                                    <TextField
                                        name="name"
                                        label="Punished person (Name/Pseudonym)"
                                        helpText="Name or pseudonym of the person completing the session."
                                        value={this.state.name}
                                        onChange={this.onChangeText}
                                    />
                                    <div className="form-group">
                                        <label htmlFor="reason">Reason</label>
                                        <textarea
                                            id="reason"
                                            name="reason"
                                            className="form-control"
                                            rows={3}
                                            value={this.state.reason}
                                            onChange={this.onChangeText}
                                        />
                                        <small className="form-text text-muted">
                                            Reason for this session.
                                        </small>
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="motionThreshold">
                                            Motion tolerance
                                        </label>
                                        <input
                                            id="motionThreshold"
                                            name="motionThreshold"
                                            type="number"
                                            className="form-control"
                                            min="0.01"
                                            max="10"
                                            step="0.01"
                                            value={this.state.motionThreshold}
                                            onChange={this.onChangeNumeric}
                                        />
                                        <small className="form-text text-muted">
                                            Higher values allow more movement before a violation is
                                            detected.
                                        </small>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="col-lg-6">
                            <div id="webcam-calibration" className="card h-100">
                                <div className="card-body">
                                    <strong className="d-block mb-3">Webcam calibration</strong>

                                    <WebcamPreview
                                        webcamStream={this.props.webcamStream}
                                        motionHistory={this.props.motionHistory}
                                        motionThreshold={this.state.motionThreshold}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="row">
                        <div className="col-lg-4 mt-4">
                            <div id="duration-settings" className="card h-100">
                                <div className="card-body">
                                    <strong className="d-block mb-3">Duration settings</strong>
                                    <div className="form-group">
                                        <label>Duration type</label>

                                        <div className="form-check">
                                            <input
                                                className="form-check-input"
                                                type="radio"
                                                name="durationMode"
                                                id="fixedDuration"
                                                value="fixed"
                                                checked={this.state.durationMode === "fixed"}
                                                onChange={this.onChangeDurationMode}
                                            />
                                            <label
                                                className="form-check-label"
                                                htmlFor="fixedDuration"
                                            >
                                                Fixed duration
                                            </label>
                                        </div>

                                        <div className="form-check">
                                            <input
                                                className="form-check-input"
                                                type="radio"
                                                name="durationMode"
                                                id="randomDuration"
                                                value="random"
                                                checked={this.state.durationMode === "random"}
                                                onChange={this.onChangeDurationMode}
                                            />
                                            <label
                                                className="form-check-label"
                                                htmlFor="randomDuration"
                                            >
                                                Random duration
                                            </label>
                                        </div>
                                    </div>
                                    {this.state.durationMode === "fixed" ? (
                                        <div className="row">
                                            <div className="col-md-6">
                                                <div className="form-group">
                                                    <label htmlFor="fixedDurationMinutes">
                                                        Duration (minutes)
                                                    </label>
                                                    <input
                                                        className="form-control"
                                                        id="fixedDurationMinutes"
                                                        name="minimumDuration"
                                                        type="number"
                                                        min={1}
                                                        max={1440}
                                                        step={1}
                                                        value={this.state.minimumDuration}
                                                        onChange={this.onChangeNumeric}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="row">
                                            <div className="col-md-6">
                                                {" "}
                                                <div className="form-group">
                                                    <label htmlFor="minimumDuration">
                                                        Minimum duration (minutes)
                                                    </label>
                                                    <input
                                                        className="form-control"
                                                        id="minimumDuration"
                                                        name="minimumDuration"
                                                        type="number"
                                                        min={1}
                                                        max={1440}
                                                        step={1}
                                                        value={this.state.minimumDuration}
                                                        onChange={this.onChangeNumeric}
                                                    />
                                                </div>
                                            </div>

                                            <div className="col-md-6">
                                                {" "}
                                                <div className="form-group">
                                                    <label htmlFor="maximumDuration">
                                                        Maximum duration (minutes)
                                                    </label>
                                                    <input
                                                        className="form-control"
                                                        id="maximumDuration"
                                                        name="maximumDuration"
                                                        type="number"
                                                        min={1}
                                                        max={1440}
                                                        step={1}
                                                        value={this.state.maximumDuration}
                                                        onChange={this.onChangeNumeric}
                                                    />
                                                    <small className="form-text text-muted">
                                                        The duration will be picked randomly within these
                                                        bounds.
                                                    </small>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="col-lg-8 mt-4">
                            <div id="penalties-encouragement" className="card h-100">
                                <div className="card-body">
                                    <strong className="d-block mb-3">
                                        Penalties &amp; encouragement
                                    </strong>{" "}
                                    <TextField
                                        name="penaltyProbabilities"
                                        label="Penalty probabilities"
                                        helpText={`Probability of penalty for each consecutive movement violation, separated by
                                   whitespace. The first violation will use the first value, the second violation
                                   will use the second value and so on until values run out, after which the last
                                   value is used for any subsequent violations.`}
                                        value={this.state.rawPenaltyProbabilities}
                                        onChange={this.onChangePenaltyProbabilities}
                                    />
                                    <SecondsField
                                        name="minimumPenalty"
                                        label="Minimum penalty (seconds)"
                                        value={this.state.minimumPenalty}
                                        onChange={this.onChangeNumeric}
                                    />
                                    <SecondsField
                                        name="maximumPenalty"
                                        label="Maximum penalty (seconds)"
                                        value={this.state.maximumPenalty}
                                        onChange={this.onChangeNumeric}
                                        helpText={`When a penalty is given for moving, the time adjustment will be picked randomly
                                   within these bounds.`}
                                    />
                                    <ProbabilityField
                                        name="encouragementProbability"
                                        label="Encouragement probability"
                                        value={this.state.encouragementProbability}
                                        onChange={this.onChangeNumeric}
                                        helpText={`At each full minute, there is a chance of receiving encouragement in the form of
                                   one of the encouragement phrases. This field controls that probability.`}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                    <div id="voice-messages" className="card mt-4">
                        {" "}
                        <div className="card-body">
                            <strong className="d-block mb-3">Voice messages</strong>

                            <div className="row">
                                <div className="col-lg-6">
                                    <MultiLineField
                                        name="getReadyPhrases"
                                        label="Get Ready phrases"
                                        helpText={`One of these phrases will be spoken at random at the start of the preparation delay,
                                   during which the person being punished is supposed to walk to the corner and assume
                                   a position they can hold for the remainder of the punishment. One phrase per line.`}
                                        value={this.state.rawGetReadyPhrases}
                                        onChange={this.onChangePhrases}
                                    />

                                    <MultiLineField
                                        name="startPhrases"
                                        label="Starting phrases"
                                        helpText={`One of these phrases will be spoken at random at the start of the punishment.
                                   One phrase per line.`}
                                        value={this.state.rawStartPhrases}
                                        onChange={this.onChangePhrases}
                                    />

                                    <MultiLineField
                                        name="scoldPhrases"
                                        label="Scolding phrases"
                                        helpText={`One of these phrases will be spoken at random when movement has been detected but
                                   a penalty has not been triggered.`}
                                        value={this.state.rawScoldPhrases}
                                        onChange={this.onChangePhrases}
                                    />
                                </div>
                                <div className="col-lg-6">
                                    <MultiLineField
                                        name="penalizePhrases"
                                        label="Penalty phrases"
                                        helpText={`One of these phrases will be spoken at random when movement has been detected and
                                   a penalty has been triggered.`}
                                        value={this.state.rawPenalizePhrases}
                                        onChange={this.onChangePhrases}
                                    />

                                    <MultiLineField
                                        name="encouragePhrases"
                                        label="Encouragement phrases"
                                        helpText={`One of these phrases may be spoken at random at any full minute as specified by the
                                   encouragement probability.`}
                                        value={this.state.rawEncouragePhrases}
                                        onChange={this.onChangePhrases}
                                    />

                                    <MultiLineField
                                        name="endPhrases"
                                        label="Ending phrases"
                                        helpText={`One of these phrases will be spoken at random when the punishment is finished.`}
                                        value={this.state.rawEndPhrases}
                                        onChange={this.onChangePhrases}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {this.state.sharePunishment && (
                        <div id="share-punishment" className="card mt-4">
                            {" "}
                            <div className="card-body">
                                <strong className="d-block mb-3">
                                    Share custom punishment
                                </strong>
                                <p>
                                    To have someone else use this preset without seeing its
                                    content, give this to them and instruct them to use the "I
                                    Have a Custom Punishment" link from the welcome screen.
                                </p>

                                <pre>{this.serializedPreset}</pre>
                            </div>
                        </div>
                    )}
                </form>
            </div>
        );
    }

    scrollToSection = (event: React.MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault();

        const sectionId = event.currentTarget.hash.substring(1);
        const section = document.getElementById(sectionId);

        if (!section) {
            return;
        }

        const headerHeight = this.headerRef.current?.offsetHeight ?? 0;

        section.style.scrollMarginTop = `${headerHeight + 20}px`;

        section.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    };

    start = (
        event:
            | React.MouseEvent<HTMLButtonElement>
            | React.FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault();
        if (this.state.sharePunishment) {
            return;
        }

        if (!isValidPreset(this.preset)) {
            alert(
                "Invalid Custom Punishment configuration. Please check your settings.",
            );
            return;
        }

        const fsm = this.props.fsm;

        fsm.loadPreset(this.preset);
        fsm.getReady();
    };

    copyPunishment = async () => {
        if (!this.canSharePunishment) {
            return;
        }

        try {
            await navigator.clipboard.writeText(serializePreset(this.preset));

            alert("Custom Punishment copied to clipboard.");
        } catch (error) {
            alert("Unable to copy Custom Punishment to clipboard.");
        }
    };

    public get preset() {
        return {
            name: this.state.name,
            ...(this.state.sharePunishment
                ? {
                    senderName: this.state.anonymousSender
                        ? "Anonymous"
                        : this.state.senderName.trim(),
                }
                : {}),
            reason: this.state.reason,
            title: this.state.title,
            motionThreshold: this.state.motionThreshold,
            durationMode: this.state.durationMode,
            durationRange: {
                minimum: this.state.minimumDuration * 60,
                maximum:
                    (this.state.durationMode === "fixed"
                        ? this.state.minimumDuration
                        : this.state.maximumDuration) * 60,
            },
            penaltyProbabilities: this.state.penaltyProbabilities,
            penaltyRange: {
                minimum: this.state.minimumPenalty,
                maximum: this.state.maximumPenalty,
            },
            encouragementProbability: this.state.encouragementProbability,
            phrases: {
                getReady: this.state.getReadyPhrases,
                start: this.state.startPhrases,
                scold: this.state.scoldPhrases,
                penalize: this.state.penalizePhrases,
                encourage: this.state.encouragePhrases,
                end: this.state.endPhrases,
            },
        };
    }

    public get canSharePunishment(): boolean {
        return (
            this.state.sharePunishment &&
            (this.state.anonymousSender || this.state.senderName.trim().length > 0) &&
            isValidPreset(this.preset)
        );
    }

    public get serializedPreset() {
        if (
            this.state.sharePunishment &&
            !this.state.anonymousSender &&
            !this.state.senderName.trim()
        ) {
            return "Please enter your name or pseudonym, or select Anonymous.";
        }

        if (!isValidPreset(this.preset)) {
            return "Invalid Custom Punishment configuration. Please check your settings.";
        }

        return serializePreset(this.preset);
    }

    isValidDuration = (value: number): boolean => {
        return Number.isInteger(value) && value >= 1 && value <= 1440;
    };

    onChangeNumeric = (event: React.FormEvent<HTMLInputElement>) => {
        const name = event.currentTarget.name;
        const value = parseFloat(event.currentTarget.value);
        const stateChange: any = { [name]: value };

        this.setState(stateChange);
    };

    onChangeText = (
        event: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const name = event.currentTarget.name;
        const value = event.currentTarget.value;
        const stateChange: any = { [name]: value };

        this.setState(stateChange);
    };

    onChangeCheckbox = (event: React.FormEvent<HTMLInputElement>) => {
        const name = event.currentTarget.name;
        const checked = event.currentTarget.checked;
        const stateChange: any = { [name]: checked };

        this.setState(stateChange);
    };

    onChangePenaltyProbabilities = (event: React.FormEvent<HTMLInputElement>) => {
        const rawValue = event.currentTarget.value;
        const stateChange: any = { rawPenaltyProbabilities: rawValue };

        try {
            stateChange.penaltyProbabilities = rawValue.split(/\s+/).map(parseFloat);
        } catch (e) {
            // noop
        }

        this.setState(stateChange);
    };

    onChangePhrases = (event: React.FormEvent<HTMLTextAreaElement>) => {
        const name = event.currentTarget.name;

        const rawName = `raw${name.charAt(0).toUpperCase()}${name.slice(1)}`;
        const rawValue = event.currentTarget.value;

        const phrases = rawValue.split("\n").map((s) => s.trim());

        const stateChange: any = {
            [name]: phrases,
            [rawName]: rawValue,
        };

        this.setState(stateChange);
    };
    onChangeDurationMode = (event: React.FormEvent<HTMLInputElement>) => {
        const durationMode = event.currentTarget.value as "fixed" | "random";
        this.setState({ durationMode });
    };
}
