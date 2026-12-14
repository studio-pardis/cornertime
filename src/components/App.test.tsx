import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { Simulate } from 'react-dom/test-utils';
import * as assert from 'assert';
import App from './App';

describe('App', () => {
    let div: HTMLDivElement;
    let app: App;

    beforeEach(() => {
        div = document.createElement('div');
        document.body.appendChild(div);

        const ref = React.createRef<App>();

        ReactDOM.render(<App ref={ref} />, div);

        assert.ok(ref.current);
        app = ref.current!;
    });

    afterEach(() => {
        ReactDOM.unmountComponentAtNode(div);
        div.remove();
    });

    function startSession() {
        app.fsm.getReady();

        while (app.fsm.state === 'preparation') {
            app.fsm.tick();
        }
    }

    function getStopButton(): HTMLButtonElement {
        const button = Array.from(
            div.querySelectorAll('button')
        ).find(button => button.textContent?.trim() === 'STOP');

        assert.ok(button, 'STOP button should be present');

        return button!;
    }

    it('renders without crashing', () => {
        assert.ok(app);
    });

    it('displays the STOP button during punishment', () => {
        startSession();

        assert.equal(app.fsm.state, 'punishment');
        assert.equal(getStopButton().disabled, false);
    });

    it('displays the STOP button during cooldown', () => {
        startSession();
        app.fsm.movementDetected();

        assert.equal(app.fsm.state, 'cooldown');
        assert.equal(getStopButton().disabled, false);
    });

    it('stops a session during punishment', () => {
        startSession();

        Simulate.click(getStopButton());

        assert.equal(app.fsm.state, 'finished');
        assert.equal(app.fsm.report().outcome, 'aborted');
        assert.ok(
            div.textContent?.includes(
                'You have voluntarily ended this session.'
            )
        );
    });

    it('stops a session during cooldown', () => {
        startSession();
        app.fsm.movementDetected();

        assert.equal(app.fsm.state, 'cooldown');

        Simulate.click(getStopButton());

        assert.equal(app.fsm.state, 'finished');
        assert.equal(app.fsm.report().outcome, 'aborted');
        assert.ok(
            div.textContent?.includes(
                'You have voluntarily ended this session.'
            )
        );
    });
});
