# Devpost draft

## Inspiration

Sharing an image shouldn't imply consenting to every subsequent edit. VEIL makes a research technique accessible to people who want to inspect its effects before sharing a photograph or illustration.

## What it does

VEIL runs an experimental DiffVax pass locally, compares the original and result, reports image quality and exports PNG. A separate metadata-cleaning workflow lets people inspect common metadata categories and save a new copy.

## How we built it

DiffVax by Ozden and colleagues supplies the neural network. VEIL adds a pinned model loader, image-validation and colour pipeline, interactive comparison, controlled evaluation harness, and local hosting and phone QR commands. The frontend is React and TypeScript. The same-origin host is FastAPI and PyTorch.

## Challenges and lessons

Distinguishing a changed image from evidence of editing resistance shaped the project. A synthetic proof measured visual fidelity before UI work. The editing study controls prompt, mask and seed. See the [measured results and limitations](docs/BENCHMARKS.md).

## What's next

Expand the test set, improve alignment with mask-aware research, verify more sharing workflows and platforms, and clarify checkpoint terms for wider release.

The specific hackathon and its rules were not supplied. Verify eligibility, disclosure, repository visibility, media constraints and submission fields against the event before submitting.
