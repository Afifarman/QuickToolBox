# QuickToolBox ADK Agent

A first, read-only assistant built on Google's Agent Development Kit (ADK). It can explain QuickToolBox and search a small starter catalog of tool categories. It cannot modify or delete data, control accounts, or perform website actions.

> **Scaffold status:** This folder follows the official ADK Python agent layout. The `uvx google-agents-cli setup` and `pip install google-adk` commands could not complete in the build workspace because PyPI DNS/network access was unavailable. Therefore this is a manually assembled ADK starter scaffold, **not** a successful Agents CLI-generated project. Install the packages before running the ADK commands below.

## Requirements

- Python 3.11 or newer
- `uv` (for Agents CLI) or `pip`
- A Gemini API key from https://aistudio.google.com/app/apikey

## Install

### Agents CLI (recommended)

```bash
uvx google-agents-cli setup
agents-cli info
agents-cli create quicktoolbox-agent -y
```

If you want to use this already-prepared project instead of generating another template, install ADK directly:

```bash
python -m venv .venv
# macOS/Linux
source .venv/bin/activate
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
python -m pip install -r requirements.txt
```

## Configure Gemini

Copy `.env.example` to `.env` inside this project folder and replace the placeholder with your own API key. Never commit `.env` or share the key.

```dotenv
GOOGLE_API_KEY=your_real_key_here
GOOGLE_GENAI_USE_ENTERPRISE=FALSE
GOOGLE_MODEL=gemini-2.5-flash
```

## Run

Run these commands from the directory containing `quicktoolbox_agent/`:

```bash
adk run quicktoolbox_agent
```

Or start the local development web UI:

```bash
adk web --port 8000
```

Then visit http://localhost:8000 and select `quicktoolbox_agent`.

## Starter tools

- `get_project_overview`: returns static project information.
- `list_tool_categories`: lists the starter tool categories.
- `search_tool_category`: searches the starter category list.

These tools are read-only and deliberately do not perform writes, deletions, deployments, or authenticated actions.

## Tests

The tool tests use only Python's standard library and can run without installing ADK:

```bash
python -m unittest discover -s tests -v
```

Official references:

- https://adk.dev/get-started/agents-cli/
- https://adk.dev/get-started/python/
- https://google.github.io/agents-cli/cli/
