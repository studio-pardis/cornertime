import assert from 'assert';
import PunishmentStateMachine from './state';
import { State, allStates } from './models';
import { vi } from 'vitest';


describe('PunishmentStateMachine', () => {
    describe('getReady', () => {
        it('(waiting) instantiates the punishment and enters preparation', () => {
            const sm = new PunishmentStateMachine();
            sm.getReady();
            assert.equal(sm.state, 'preparation');
            assert.equal(sm.events[0].eventType, 'getReady');
        });

        it('(any other state) complains loudly', () => {
            allStates.forEach((state) => {
                if (state === 'waiting') {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                assert.throws(() => { sm.getReady(); });
            });
        });
    });

    describe('start', () => {
        it('(preparation) starts the punishment', () => {
            const sm = new PunishmentStateMachine();
            sm.getReady();
            sm.start();
            assert.equal(sm.state, 'punishment');
            assert.equal(sm.events[0].eventType, 'getReady');
            assert.equal(sm.events[1].eventType, 'start');
        });

        it('(any other state) complains loudly', () => {
            allStates.forEach((state) => {
                if (state === 'preparation') {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                assert.throws(() => { sm.start(); });
            });
        });
    });

    describe('scold', () => {
        it('(punishment) scolds and enters cooldown', () => {
            const sm = new PunishmentStateMachine('punishment');
            sm.scold();
            assert.equal(sm.state, 'cooldown');
            assert.equal(sm.events[0].eventType, 'scold');
        });

        it('(any other state) complains loudly', () => {
            allStates.forEach((state) => {
                if (state === 'punishment') {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                assert.throws(() => { sm.scold(); });
            });
        });
    });

    describe('encourage', () => {
        it('(punishment) gives encouragement', () => {
            const sm = new PunishmentStateMachine('punishment');
            sm.encourage();
            assert.equal(sm.events[0].eventType, 'encourage');
        });

        it('(any other state) complains loudly', () => {
            allStates.forEach((state) => {
                if (state === 'punishment') {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                assert.throws(() => { sm.encourage(); });
            });
        });
    });

    describe('penalize', () => {
        it('(punishment) raises the total duration and enters cooldown', () => {
            const sm = new PunishmentStateMachine('punishment');
            assert.equal(sm.totalDuration, sm.initialDuration);
            sm.penalize();
            assert(sm.totalDuration > sm.initialDuration);
            assert.equal(sm.state, 'cooldown');
            assert.equal(sm.events[0].eventType, 'penalize');
        });

        it('(any other state) complains loudly', () => {
            allStates.forEach((state) => {
                if (state === 'punishment') {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                assert.throws(() => { sm.penalize(); });
            });
        });
    });

    describe('end', () => {
        it('(punishment, cooldown) ends the punishment', () => {
            const states: State[] = ['punishment', 'cooldown'];
            states.forEach((state) => {
                const sm = new PunishmentStateMachine(state);
                sm.end();
                assert(sm.state === 'finished');
            });
        });

        it('(any other state) complains loudly', () => {
            allStates.forEach((state) => {
                if (state === 'punishment' || state === 'cooldown') {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                assert.throws(() => { sm.end(); });
            });
        });
    });

        describe('abort', () => {
        function createRunningSession() {
            const sm = new PunishmentStateMachine();
            sm.getReady();

            while (sm.state === 'preparation') {
                sm.tick();
            }

            return sm;
        }

        it('(punishment) aborts the session', () => {
            const sm = createRunningSession();
            sm.currentTime = 95;

            sm.abort();

            assert.equal(sm.state, 'finished');
            assert.equal(sm.outcome, 'aborted');
            assert.equal(sm.currentTime, 95);

            const report = sm.report();

            assert.equal(report.reportVersion, 3);
            assert.equal(report.outcome, 'aborted');
            assert.equal(report.elapsedDuration, 95);
            assert.equal(report.abortReason, undefined);
            assert.equal(report.events[report.events.length - 1].eventType, 'abort');
        });

        it('(cooldown) aborts the session', () => {
            const sm = createRunningSession();
            sm.currentTime = 95;
            sm.movementDetected();

            assert.equal(sm.state, 'cooldown');

            sm.abort();

            assert.equal(sm.state, 'finished');
            assert.equal(sm.outcome, 'aborted');
        });

        it('neutralizes recent violations and preserves older ones', () => {
            const sm = createRunningSession();
            const initialDuration = sm.initialDuration;

            sm.currentTime = 95;
            sm.movementDetected();
            sm.cooldownFinished();

            sm.currentTime = 110;
            sm.movementDetected();
            sm.cooldownFinished();

            const preservedDuration = sm.totalDuration;

            sm.currentTime = 115;
            sm.movementDetected();

            assert.equal(sm.violations, 3);
            assert(sm.totalDuration > preservedDuration);

            sm.currentTime = 120;
            sm.abort();

            assert.equal(sm.violations, 2);
            assert.equal(sm.totalDuration, preservedDuration);
            assert(sm.totalDuration > initialDuration);
            assert.equal(sm.currentTime, 120);

            const violations = sm.events.filter(event =>
                event.eventType === 'scold' ||
                event.eventType === 'penalize'
            );

            assert.deepEqual(
                violations.map(event => event.time),
                [95, 110]
            );

            const report = sm.report();

            assert.equal(report.violations, 2);
            assert.equal(report.totalDuration, preservedDuration);
            assert.equal(report.elapsedDuration, 120);
        });

        it('neutralizes recent scold events', () => {
            const sm = createRunningSession();
            const initialDuration = sm.initialDuration;

            sm.currentTime = 118;
            sm.movementDetected();

            assert.equal(sm.violations, 1);

            sm.currentTime = 120;
            sm.abort();

            assert.equal(sm.violations, 0);
            assert.equal(sm.totalDuration, initialDuration);
            assert.equal(
                sm.events.some(event => event.eventType === 'scold'),
                false
            );
        });

        it('stops the clock and cancels speech', () => {
            const sm = createRunningSession();

            const clockSpy = vi.spyOn(sm, 'stopClock');
            const speechSpy = vi.spyOn(sm.speech, 'cancel');
            const phraseSpy = vi.spyOn(sm.speech, 'speakRandomPhrase');

            sm.abort();

            assert.equal(clockSpy.mock.calls.length, 1);
            assert.equal(speechSpy.mock.calls.length, 1);
            assert.equal(phraseSpy.mock.calls.length, 0);
        });

        it('clears residual motion measurements', () => {
            const sm = createRunningSession();

            sm.handleMotionUpdate(0.5);

            assert(sm.currentTickMotionSum > 0);
            assert(sm.currentTickMotionCount > 0);

            sm.abort();

            assert.equal(sm.currentTickMotionSum, 0);
            assert.equal(sm.currentTickMotionCount, 0);
        });

        it('stores an optional trimmed abort reason', () => {
            const sm = createRunningSession();

            sm.abort('  Physical discomfort  ');

            assert.equal(
                sm.report().abortReason,
                'Physical discomfort'
            );
        });

        it('omits empty abort reasons', () => {
            const sm = createRunningSession();

            sm.abort('   ');

            assert.equal('abortReason' in sm.report(), false);
        });

        it('ignores repeated abort requests', () => {
            const sm = createRunningSession();

            sm.abort('First reason');

            const eventCount = sm.events.length;
            const totalDuration = sm.totalDuration;

            sm.abort('Second reason');

            assert.equal(sm.events.length, eventCount);
            assert.equal(sm.totalDuration, totalDuration);
            assert.equal(sm.abortReason, 'First reason');
        });

        it('ignores abort requests outside an active session', () => {
            const states: State[] = [
                'waiting',
                'preparation',
                'finished',
            ];

            states.forEach(state => {
                const sm = new PunishmentStateMachine(state);

                sm.abort();

                assert.equal(sm.state, state);
                assert.equal(sm.events.length, 0);
                assert.equal(sm.outcome, null);
            });
        });

        it('clears abort information when resetting the session', () => {
            const sm = createRunningSession();

            sm.abort('Physical discomfort');
            sm.reset();

            assert.equal(sm.state, 'waiting');
            assert.equal(sm.outcome, null);
            assert.equal(sm.abortReason, undefined);
            assert.equal(sm.events.length, 0);
            assert.equal(sm.violations, 0);
            assert.equal(sm.totalDuration, sm.initialDuration);
        });
    });

    describe('movementDetected', () => {
        it('(punishment) either scolds or penalizes, depending on luck', () => {
            // default preset: always scold at the first time, always penalize after that
            const sm = new PunishmentStateMachine('punishment');
            sm.movementDetected();
            sm.cooldownFinished();
            sm.movementDetected();
            sm.cooldownFinished();
            sm.movementDetected();

            assert.equal(sm.events.length, 3);
            assert.equal(sm.events[0].eventType, 'scold');
            assert.equal(sm.events[1].eventType, 'penalize');
            assert.equal(sm.events[2].eventType, 'penalize');
        });

        it('(cooldown) does nothing until cooldown has been finished', () => {
            const sm = new PunishmentStateMachine('punishment');
            sm.movementDetected();
            sm.movementDetected(); // this should not cause an event
            sm.cooldownFinished();
            sm.movementDetected();

            assert(sm.totalDuration > sm.initialDuration);
            assert.equal(sm.events.length, 2);
            assert.equal(sm.events[0].eventType, 'scold');
            assert.equal(sm.events[1].eventType, 'penalize');
        });

        it('(any other state) does nothing', () => {
            allStates.forEach((state) => {
                if (state === 'punishment') {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                sm.movementDetected();
                assert.equal(sm.events.length, 0);
            });
        });
    });

    describe('tick', () => {
        it('(preparation) starts the punishment at t=0', () => {
            const sm = new PunishmentStateMachine('preparation');

            sm.tick();
            assert.equal(sm.state, 'preparation');

            sm.currentTime = 0 - 1;
            sm.tick();
            assert.equal(sm.state, 'punishment');
        });

        it('(punishment) if movement threshold has been exceeded, punishes or scolds', () => {
            const sm = new PunishmentStateMachine('punishment');
            sm.currentTime = 0;
            sm.handleMotionUpdate(200);
            sm.tick();

            assert.equal(sm.state, 'cooldown');
        });

        it('(punishment, cooldown) ends the punishment when the total time has been reached', () => {
            const states: State[] = ['punishment', 'cooldown'];
            states.forEach((initialState) => {
                const sm = new PunishmentStateMachine(initialState);
                sm.totalDuration = 300;
                sm.cooldownEndTime = sm.totalDuration + 10;

                sm.currentTime = sm.totalDuration - 10;
                sm.tick();
                assert.equal(sm.state, initialState);

                sm.currentTime = sm.totalDuration - 1;
                sm.tick();
                assert.equal(sm.state, 'finished');
            });
        });

        it('(cooldown) ends the cooldown when the cooldown end has been reached', () => {
            const sm = new PunishmentStateMachine('cooldown');
            sm.totalDuration = 300;
            sm.cooldownEndTime = sm.totalDuration - 10;

            sm.currentTime = sm.cooldownEndTime - 1;
            sm.tick();
            assert.equal(sm.state, 'punishment');
        });

        it('(any other state) complains loudly', () => {
            allStates.forEach((state) => {
                if (['preparation', 'punishment', 'cooldown'].indexOf(state) >= 0) {
                    return;
                }

                const sm = new PunishmentStateMachine(state);
                assert.throws(() => sm.tick());
            });
        });
    });

    it('eventually finishes with the default preset', () => {
        const sm = new PunishmentStateMachine();
        sm.getReady();
        while (sm.state !== 'finished') {
            sm.tick();
        }
    });
});
