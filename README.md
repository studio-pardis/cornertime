
# Corner Time V2.0

Corner Time is a browser-based application designed for voluntary corner time sessions, combining voice instructions, configurable session parameters, webcam-based motion detection and session reports.

Originally developed by Santtu Pajukanta, Corner Time was inspired by the now-defunct **Virtual Corner Time** application, formerly hosted on Heroku.

Corner Time V2.0 is a modernized version of Santtu Pajukanta's application, developed and maintained by **Studio PARDIS**.

The project aims to preserve the spirit of its predecessors while improving usability, reliability and compatibility with modern web browsers.

Corner Time runs entirely in the browser and does not require a dedicated backend.

## Project history

The original Corner Time project was created by Santtu Pajukanta as an independent reimplementation of Virtual Corner Time, an application formerly hosted on Heroku that is no longer available.

Corner Time V2.0 continues the development of Santtu Pajukanta's open-source project under the name Studio PARDIS.

Rather than rebuilding the application from scratch, this modernization builds upon the existing codebase, preserving its core principles while updating its technical foundations, user interface and functionality.

The original project's authorship, MIT license and Git commit history have been preserved.

## Features

- Voice-guided corner time sessions.
- Fixed or randomized session duration.
- Customizable session parameters and voice messages.
- Webcam-based motion detection.
- Live webcam preview and visual motion indicator.
- Adjustable motion tolerance.
- Import and export of custom punishment presets.
- Session reports with duration, events and movement violations.
- Import and viewing of previously generated session reports.
- Browser-based operation without requiring a dedicated backend.

## What's new in V2.0

Corner Time V2.0 introduces significant improvements over the original application:

### User interface

- Redesigned user interface with a modern and consistent visual style.
- Improved navigation and screen organization.
- Dedicated interfaces for creating custom punishments, loading existing presets and viewing session reports.
- Integrated webcam preview and real-time motion visualization.

### Session management

- Improved configuration of fixed and randomized session durations.
- Extended session parameters, including sender, recipient and reason.
- Improved custom punishment import and validation.
- Clearer presentation of session parameters during preparation.

### Session reports

- Extended and versioned report format.
- Improved report presentation and readability.
- Enhanced report import validation and error handling.

### Technical modernization

- Migration from Create React App to Vite.
- Updated TypeScript and development dependencies.
- Migration of automated tests to Vitest.
- Improved build process and reproducible dependency installation.
- Codebase cleanup and improved maintainability.

## Project status

Corner Time V2.0 is currently under active development and has not yet been officially released.

The current development phase focuses on:

- Completing the modernization of the original application.
- Improving usability and reliability.
- Testing webcam-based motion detection under different conditions.
- Validating session management and report generation.
- Preparing the first public beta release.

A dedicated feedback form is also planned to allow beta testers to report bugs, share their experiences and suggest improvements.

The priority is to deliver a stable and reliable application rather than rush its release.

## Try it out!

Corner Time V2.0 will be available directly from your web browser, without requiring any software installation or user account.

The application will be hosted on GitHub Pages.

The public beta is not yet available. A link to the application will be provided here once the first beta version is released.

A compatible webcam and a modern web browser with webcam access and speech synthesis support are required for the full session experience.

## Feedback & contributions

Community feedback is an important part of the development of Corner Time V2.0.

Users are encouraged to share their experiences, report bugs and suggest improvements.

A dedicated feedback form will be made available alongside the first public beta release, allowing users to provide feedback without requiring a GitHub account.

Developers are also welcome to explore the source code, submit issues and propose improvements through pull requests.

All contributions, whether technical or non-technical, are appreciated.

## Development

### Prerequisites

- Node.js
- npm
- Git

The project is developed using TypeScript, React and Vite.

### Install dependencies

```bash
npm ci
```

### Start the development server

```bash
npm start
```

### Run automated tests

```bash
npm test
```

### Run TypeScript type checking

```bash
npx tsc --noEmit
```

### Build for production

```bash
npm run build
```

### Preview the production build

```bash
npx vite preview
```

The production build is generated in the `dist` directory.

## Import/export format

Corner Time uses a self-contained text format for sharing custom punishment presets and session reports without requiring a dedicated backend.

The format consists of Base64-encoded JSON documents enclosed within specific headers and footers. This makes them easy to identify, copy, paste and share.

### Custom punishment presets

Custom punishment presets contain the configuration parameters required to prepare a session.

### Session reports

Session reports contain information about completed sessions, including their duration, events and recorded movement violations.

### Security and limitations

Base64 is an encoding format, not an encryption mechanism. Encoded documents can be decoded and their contents inspected or modified.

Session reports are not digitally signed and should not be considered tamper-proof evidence.

Corner Time is designed for voluntary use and is not intended to serve as a secure monitoring or verification system.

## Open source & license

Corner Time V2.0 is an open-source project released under the MIT License, continuing the licensing approach of the original Corner Time project.

Everyone is welcome to use, study, modify and redistribute the source code, subject to the terms of the license.

Studio PARDIS is committed to preserving the open-source nature of the project and respecting the work of its original authors and contributors.

Copyright:

- Corner Time (c) 2018–2024 The Corner Time Authors
- Corner Time V2.0 contributions (c) 2026 Studio PARDIS

See the [LICENSE](LICENSE) file for the full license text.
