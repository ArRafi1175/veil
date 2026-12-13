# Anti-Slop design audit

During mode was selected by the brief's request to apply the skill throughout and audit at the end. The original direction is a darkroom-inspired consumer image workspace. Visual rationale is recorded in [Decisions](DECISIONS.md).

## Hard gate

| Rule | Evidence |
| --- | --- |
| R-02 | Interface copy uses sentence punctuation and avoids em dashes. |
| R-03 | Browser tests exercise desktop and emulated Pixel 7 at default and larger text sizes, and check for horizontal overflow. |
| R-17 | Displayed image metrics come from the local API or checked-in benchmark outputs. |
| R-18 | No testimonials in the interface. |
| R-23 | The brief commissioned an original mark and icons. The Lab uses the actual programmatically illustrated fixture and recorded outputs. |
| R-24 | Navigation resolves to workspace, Lab, privacy, method, making-of and settings content. |
| R-25 | Paper and secondary text are bright against near-black or charcoal. The green action uses dark text. |
| R-26 | Button and link behaviour is documented below. |
| R-27 | The workspace renders upload, validation, processing, result and recoverable error states. |
| R-28 | No template FAQ. |
| R-32 | Controls use native buttons, links, details, file and range inputs with visible focus. The comparison slider is tested with ArrowRight. |
| R-33 | Interface changes are committed directly in the React and CSS sources. |
| R-34 | One darkroom theme and a text-size preference. Tests toggle larger text in both viewports. |
| R-35 | Ran a production build and recorded the control paths below. |
| R-36 | Proof, performance and editing observations correspond to raw measurement files. |
| R-37 | The owner provided design direction before implementation. |
| R-38 | Lab imagery and document links correspond to actual project evidence. |
| R-39 | Native control semantics, visible focus, 44 px targets, image labels and document landmarks. |
| R-40 | Images and canvas specify geometry, production JS uses a module and the initial app shell has no external script or font dependencies. |

## Purpose gate

| Rules | Evidence |
| --- | --- |
| R-01, R-09, R-10, R-12, R-13 | Solid surfaces, no decorative gradients, badge effects, glass, glow or shadow. A line of engine status reports actual readiness. |
| R-04, R-07, R-22 | Crop marks label the drop area. The wordmark consists of three cuts through a V motif. Lab images show the actual experiment. |
| R-06 | Serif headline recalls print captions. System controls prioritise familiarity and readability. |
| R-08, R-14 | Direct action labels and line-divided research sections. No decorative arrow stack or feature cards. |
| R-19 | Motion 1. Visual movement follows direct input. |

## Liveliness and craftsmanship

Energy 2 uses a large editorial headline balanced by plain controls. Rhythm 3 moves from an asymmetric hero to a working split layout and linear evidence sections. Motion 1 keeps the focus on direct image manipulation. Space groups the input, canvas and evidence. The green accent indicates action, focus or comparison. Crop marks repeat the image inspection motif.

C-1 through C-5 are supported by recorded reasons, native working controls, data-driven content, mobile/browser testing and actual published results. R-05 uses different layouts for different tasks. R-11 uses square image framing and lightly rounded controls. R-15 labels the work directly. R-16 avoids performance slogans. R-20 and R-30 use the original crop-mark identity. R-21 uses a dark surround for image inspection. R-29 limits colour to neutrals, the green accent and an error colour. R-31 reasons are linked above.

## Observed control paths

The Playwright suite checks Choose and Replace opening a file chooser, a corrupted image showing an error, drag-and-drop preview, protection loading and results, arrow-key split movement, side-by-side and return to slider, Fit, Actual size and 2× controls, amplified view and return, PNG download, metadata disclosure, clean download, Remove clearing the stage, Lab disclosures and local reports, working section anchors, Larger text, offline shell, and mocked browser install-prompt invocation and mobile dismissal. Static outbound links resolve to the cited upstream research and GitHub documentation. Native PWA installation and broader assistive-technology coverage remain unverified.

The principal text colour combinations were checked using relative luminance. Paper on the page was 17.16:1, secondary text on the panel 8.30:1, dark text on green 14.49:1, and error text on the panel 10.31:1.
