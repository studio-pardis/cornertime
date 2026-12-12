import {
    Preset,
    Event,
    EventType,
    State,
    defaultPreset,
    Report,
    PreparationDetails,
    SessionOutcome,
} from './models';
import { randomInteger } from './random';
import getSpeech from './speech';
import getSettings from './settings';

export type Listener = () => void;

const PREPARATION_SECONDS = 10;
const COOLDOWN_SECONDS = 5;
const INTERRUPTION_GRACE_SECONDS = 10;

export default class PunishmentStateMachine {
    preset: Preset = defaultPreset;
    preparationDetails: PreparationDetails | null = null;
    initialDuration: number = 0;
    totalDuration: number = 0;
    startedAt: string = ''; // ISO-8601 timestamp
    events: Event[] = [];
    state: State = 'waiting';
    speech = getSpeech();
    context = {};
    settings = getSettings();
    violations = 0;
    listeners: Listener[] = [];
    currentTime = 0;
    cooldownEndTime = 0;
    timer = 0;
    currentTickMotionSum = 0;
    currentTickMotionCount = 0;
    outcome: SessionOutcome | null = null;
    abortReason: string | undefined = undefined;

    public get currentTickMotionAverage() {
        if (this.currentTickMotionCount === 0) {
            return 0;
        } else {
            return this.currentTickMotionSum / this.currentTickMotionCount;
        }
    }

    public get timeLeft() {
        return this.totalDuration - this.currentTime;
    }

    /**
     * @param state For testing. Production use should always reset to 'waiting'.
     */
    constructor(state: State = 'waiting') {
        this.reset(state);
    }

    /**
     * @param state For testing. Production use should always reset to 'waiting'.
     */
    reset(state: State = 'waiting') {
        const range = this.preset.durationRange;

        if (this.preset.durationMode === 'fixed') {
            this.initialDuration = range.minimum;
        } else if (this.preset.durationMode === 'random') {
            const minimumMinutes = Math.ceil(range.minimum / 60);
            const maximumMinutes = Math.floor(range.maximum / 60);

            this.initialDuration = randomInteger(minimumMinutes, maximumMinutes + 1) * 60;
        } else {
            // Legacy V1.0: random duration in seconds.
            this.initialDuration = randomInteger(range.minimum, range.maximum);
        }
        this.totalDuration = this.initialDuration;
        this.startedAt = '';
        this.preparationDetails = null;
        this.events = [];
        this.state = state;
        this.context = {}; // TODO
        this.settings = getSettings();
        this.violations = 0;
        this.cooldownEndTime = 0;
        this.currentTime = -PREPARATION_SECONDS;
        this.currentTickMotionSum = 0;
        this.currentTickMotionCount = 0;
        this.outcome = null;
        this.abortReason = undefined;
    }

    loadPreset(preset: Preset, preparationDetails: PreparationDetails | null = null) {
        this.preset = preset;
        this.reset();

        this.preparationDetails = preparationDetails;

        if (preparationDetails !== null) {
            this.settings.threshold = preparationDetails.motionThreshold.effective;
        } else if (typeof preset.motionThreshold === 'number') {
            this.settings.threshold = preset.motionThreshold;
        }
    }
    // BEGIN STATE TRANSITION METHODS

    getReady() {
        this.transition(['waiting'], 'preparation', 'getReady');
        this.startClock();
    }

    start() {
        this.transition(['preparation'], 'punishment', 'start');
        this.startedAt = new Date().toISOString();
    }

    scold() {
        this.transition(['punishment'], 'cooldown', 'scold');
    }

    penalize() {
        const range = this.preset.penaltyRange;
        const penalty = randomInteger(range.minimum, range.maximum);
        this.transition(['punishment'], 'cooldown', 'penalize', penalty);
    }

    cooldownFinished() {
        this.transition(['cooldown'], 'punishment');
    }

    end() {
        if (this.state !== 'punishment' && this.state !== 'cooldown') {
            throw new TypeError(`cannot go to finished from ${this.state}`);
        }

        this.outcome = 'completed';
        this.stopClock();
        this.transition(['punishment', 'cooldown'], 'finished', 'end');
    }

    abort(reason?: string) {
        if (this.state !== 'punishment' && this.state !== 'cooldown') {
            return;
        }

        this.stopClock();
        this.speech.cancel();

        this.neutralizeRecentViolations();

        this.outcome = 'aborted';
        this.abortReason = reason?.trim() || undefined;

        this.currentTickMotionSum = 0;
        this.currentTickMotionCount = 0;

        this.transition(['punishment', 'cooldown'], 'finished', 'abort');
    }

    // END STATE TRANSITION METHODS

    transition(fromStates: State[], toState: State, eventType?: EventType, adjustment: number = 0) {
        if (fromStates.indexOf(this.state) < 0) {
            throw new TypeError(`cannot go to ${toState} from ${this.state}`);
        }

        this.state = toState;
        this.totalDuration += adjustment;

        if (!eventType) {
            return;
        }

        this.events.push({
            adjustment,
            eventType,
            time: this.currentTime,
        });

        if (eventType !== 'abort') {
            const phrases = this.preset.phrases[eventType];
            if (phrases.length > 0) {
                this.speech.speakRandomPhrase(phrases, this.context);
            }
        }

        this.updateListeners();
    }

    updateListeners() {
        this.listeners.forEach((listener) => listener());
    }

    addListener(listener: Listener) {
        this.listeners.push(listener);
    }

    removeListener(listener: Listener) {
        const idx = this.listeners.indexOf(listener);
        if (idx >= 0) {
            delete this.listeners[idx];
        }
    }

    encourage() {
        if (this.state !== 'punishment') {
            throw new TypeError(`cannot encourage in state ${this.state}`);
        } else if (this.preset.phrases.encourage.length === 0) {
            return;
        }

        this.events.push({
            eventType: 'encourage',
            adjustment: 0,
            time: this.currentTime,
        });
        this.speech.speakRandomPhrase(this.preset.phrases.encourage, this.context);

        this.updateListeners();
    }

    movementDetected() {
        if (this.state !== 'punishment') {
            return;
        }

        let penaltyProbability = this.preset.penaltyProbabilities[this.violations];
        this.violations += 1;
        this.cooldownEndTime = this.currentTime + COOLDOWN_SECONDS;

        if (typeof penaltyProbability === 'undefined') {
            const lastIndex = this.preset.penaltyProbabilities.length - 1;
            penaltyProbability = this.preset.penaltyProbabilities[lastIndex];
        }

        if (Math.random() < penaltyProbability) {
            this.penalize();
        } else {
            this.scold();
        }
    }

    startClock() {
        if (process.env.NODE_ENV === 'test') {
            return;
        }

        this.timer = window.setInterval(() => this.tick(), 1000);
    }

    stopClock() {
        if (process.env.NODE_ENV === 'test') {
            return;
        }

        window.clearInterval(this.timer);
    }

    handleMotionUpdate(magnitude: number) {
        if (this.state !== 'punishment') {
            return;
        }

        this.currentTickMotionSum += magnitude;
        this.currentTickMotionCount += 1;
    }

    tick() {
        this.currentTime += 1;

        switch (this.state) {
            case 'preparation':
                if (this.currentTime >= 0) {
                    this.start();
                }
                break;

            case 'cooldown':
                if (this.currentTime >= this.totalDuration) {
                    this.end();
                } else if (this.currentTime >= this.cooldownEndTime) {
                    this.cooldownFinished();
                }
                break;

            case 'punishment':
                if (this.currentTime >= this.totalDuration) {
                    this.end();
                } else if (this.currentTickMotionSum > this.settings.threshold) {
                    this.movementDetected();
                } else if (
                    this.currentTime % 60 === 0 &&
                    Math.random() < this.preset.encouragementProbability
                ) {
                    // On full minutes there is a chance of receiving encouragement.
                    this.encourage();
                }
                break;

            case 'waiting':
            case 'finished':
            default:
                throw TypeError(`Clock should not be running in ${this.state}`);
        }

        this.currentTickMotionSum = 0;

        this.updateListeners();
    }

    report(): Report {
        if (this.state !== 'finished') {
            throw new TypeError(`report is not available in ${this.state}`);
        }

        if (this.outcome === null) {
            throw new TypeError('session outcome is missing');
        }

        return {
            reportVersion: 3,
            ...(this.preparationDetails !== null ? { preparation: this.preparationDetails } : {}),
            name:
                this.preparationDetails?.recipient.effective ??
                (this.preset.name?.trim() || this.settings.name),
            ...(this.preset.reason?.trim() ? { reason: this.preset.reason.trim() } : {}),
            presetTitle: this.preset.title,
            initialDuration: this.initialDuration,
            totalDuration: this.totalDuration,
            startedAt: this.startedAt,
            events: this.events,
            violations: this.violations,
            outcome: this.outcome,
            elapsedDuration: Math.max(0, this.currentTime),
            ...(this.abortReason !== undefined ? { abortReason: this.abortReason } : {}),
        };
    }

    private neutralizeRecentViolations() {
        const cutoff = this.currentTime - INTERRUPTION_GRACE_SECONDS;

        this.events = this.events.filter((event) => {
            const isViolation = event.eventType === 'scold' || event.eventType === 'penalize';

            if (isViolation && event.time > cutoff) {
                this.violations--;
                this.totalDuration -= event.adjustment;
                return false;
            }

            return true;
        });
    }
}
