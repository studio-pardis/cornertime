
import * as React from 'react';

interface WebcamPreviewProps {
    webcamStream: MediaStream | null;
    motionHistory: number[];
    motionThreshold: number;
}

export default class WebcamPreview extends React.Component<WebcamPreviewProps, {}> {
    private preview: HTMLVideoElement | null = null;

    componentDidMount() {
        this.updatePreview();
    }

    componentDidUpdate() {
        this.updatePreview();
    }

    private updatePreview() {
        if (this.preview && this.preview.srcObject !== this.props.webcamStream) {
            this.preview.srcObject = this.props.webcamStream;
        }
    }

    private renderMotionGraph() {
        const width = 640;
        const height = 150;
        const threshold = this.props.motionThreshold;
        const history = this.props.motionHistory;
        const scale = Math.max(1, threshold * 2);

        const y = (value: number) =>
            height - 8 - (value / scale) * (height - 16);

        const points = history.map((value, index) => {
            return `${width - (history.length - 1 - index) * width / 79},${y(value)}`;
        }).join(' ');

        return (
            <svg
                viewBox={`0 0 ${width} ${height}`}
                width="100%"
                role="img"
                aria-label="Live movement graph and detection threshold"
                style={{
                    display: 'block',
                    height: '100%',
                    background: 'transparent',
                    pointerEvents: 'none'
                }}
            >
                {[0.25, 0.5, 0.75].map(fraction =>
                    <line
                        key={fraction}
                        x1="0"
                        x2={width}
                        y1={height * fraction}
                        y2={height * fraction}
                        stroke="#344154"
                        strokeDasharray="4 5"
                    />
                )}

                <line
                    x1="0"
                    x2={width}
                    y1={y(threshold)}
                    y2={y(threshold)}
                    stroke="#f2c94c"
                    strokeWidth="2"
                />

                <polyline
                    points={points}
                    fill="none"
                    stroke="#62adff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    render() {
        return (
            <div className="text-center">                    <div style={{
                position: 'relative',
                maxWidth: '640px',
                margin: '0 auto'
            }}>
                <video
                    ref={element => { this.preview = element; }}
                    autoPlay
                    muted
                    playsInline
                    style={{
                        display: 'block',
                        width: '100%',
                        maxWidth: '640px',
                        height: 'auto',
                        margin: '0 auto',
                        backgroundColor: '#111'
                    }}
                />

                <div style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    width: '100%',
                    height: '25%',
                    overflow: 'hidden',
                    pointerEvents: 'none'
                }}>
                    {this.renderMotionGraph()}
                </div>
            </div>

                <div style={{
                    maxWidth: '640px',
                    margin: '16px auto 0',
                    textAlign: 'left'
                }}>
                    <div
                        className="d-flex justify-content-between mb-2"
                        style={{ fontSize: '0.85rem' }}
                    >
                        <span style={{ color: '#62adff' }}>
                            Movement (blue)
                        </span>
                        <span style={{ color: '#f2c94c' }}>
                            Detection threshold (yellow)
                        </span>
                    </div>

                    <small className="text-muted d-block mt-2">
                        Rolling one-second movement estimate for camera calibration.
                    </small>
                </div>

                {!this.props.webcamStream &&
                    <p className="text-muted mt-3 mb-0">
                        Waiting for webcam access...
                    </p>
                }
            </div>
        );
    }
}
