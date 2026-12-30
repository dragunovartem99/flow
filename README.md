# Flow

Declarative [tmux](https://github.com/tmux/tmux) sessions for web development

- Zero runtime dependencies, pure ESM JavaScript with bundled TypeScript declarations
- Windows, split panes, layouts, per-window and per-pane `cwd` and environment variables
- `.flow.json` with comments, `flow.config.json` or `package.json#flow`, with upward discovery
- Sensible defaults even without a config file, and a built-in `flow init` scaffolder

## Requirements

- Node.js 22+
- `tmux` installed and available on `PATH`

## Installation

Install once globally and run `flow` in any project:

```sh
npm install -g @dragunovartem99/flow
```

Or keep it project-local and run it via npm:

```sh
npm install --save-dev @dragunovartem99/flow
```

```json
{
    "scripts": {
        "flow": "flow"
    }
}
```

## Quick start

Run inside your project directory:

```sh
flow
```

- If `.flow.json` (or `flow.config.json` / `package.json#flow`) exists in the current or a parent directory, Flow uses it. Old `0.1.x` configs work unchanged.
- Without a config file, Flow creates a session named after the directory with `dev` (`npm run dev`, if `package.json` has a `dev` script), `nvim` (`nvim .`) and `pi` (`pi`) windows in that order — no plain shell window.
- If the session is already running, Flow attaches to it instead of duplicating windows. Pass `--fresh` to recreate it from config.

To generate a config file:

```sh
flow init
```

`flow init` writes a starter `.flow.json` for the current project and adds `"flow": "flow"` to `package.json` scripts when a `package.json` exists.

## Configuration

`.flow.json` supports `//` and `/* */` comments. Config is looked up from the current working directory upwards; pass `--config <path>` to pick a specific file. Relative `root` and `cwd` values are resolved against the directory containing the config file (or the current directory for default config).

```jsonc
{
    // Optional; defaults to the directory name (session names cannot contain "." or ":")
    "session": "my-app",
    // Optional base directory for all windows, relative to this file
    "root": ".",
    "windows": [
        {
            "name": "dev",
            "command": "npm run dev -- --host",
            "cwd": "packages/frontend",
            "env": { "PORT": "5173" },
        },
        { "name": "nvim", "command": "nvim ." },
        { "name": "pi", "command": "pi" },
        {
            "name": "work",
            // Any tmux layout, e.g. main-vertical, tiled, even-horizontal. Defaults to tiled for multiple panes.
            "layout": "main-vertical",
            "panes": [
                { "command": "npm run test -- --watch" },
                {
                    // horizontal = left/right (tmux -h), vertical = top/bottom (tmux -v)
                    "split": "vertical",
                    "size": 30,
                    "command": "git status",
                    "cwd": ".",
                    "env": { "GIT_PAGER": "cat" },
                },
            ],
        },
        { "name": "shell" },
    ],
}
```

Field reference:

| Field     | Where           | Meaning                                                                             |
| --------- | --------------- | ----------------------------------------------------------------------------------- |
| `session` | top level       | tmux session name (no `.` or `:`). Default: directory name                          |
| `root`    | top level       | Base directory for relative `cwd` paths, relative to the config file directory      |
| `windows` | top level       | Non-empty array of windows (required in a config file)                              |
| `name`    | window          | Window name                                                                         |
| `command` | window or pane  | Command typed into the shell and executed with Enter. Omit for a plain shell        |
| `cwd`     | window or pane  | Working directory (pane `cwd` is relative to window `cwd`)                          |
| `env`     | window or pane  | Environment variables (`KEY=value`); pane values override window values             |
| `layout`  | window          | tmux layout applied after creating splits                                           |
| `panes`   | window          | Array of panes. The first item is the window's initial pane; later items are splits |
| `split`   | pane (index 1+) | `"horizontal"` (left/right, default) or `"vertical"` (top/bottom)                   |
| `size`    | pane (index 1+) | New pane size as a percentage of the window (1–99)                                  |

A window uses either `command` (plus `cwd`/`env`) or `panes`, not both.

Commands are sent via tmux `send-keys -l` with argument arrays (never joined into a shell command string), so nested quotes, `$` variables and pipes are passed through literally.

## CLI

```text
flow [up] [options]      Create (if needed) and attach to a session
flow init [options]      Create a starter .flow.json and add the npm script
flow config [options]    Print the resolved session plan as JSON (dry run)
flow kill [options]      Kill the project's tmux session
```

Options:

| Flag                   | Description                                   |
| ---------------------- | --------------------------------------------- |
| `-c, --config <path>`  | Explicit config file path                     |
| `-s, --session <name>` | Override the session name                     |
| `-d, --detached`       | Create the session without attaching          |
| `--fresh`              | Kill an existing session before creating it   |
| `--force`              | Overwrite an existing file during `flow init` |
| `-h, --help` / `-v`    | Help or version                               |

When run **inside an existing tmux session**, `flow` uses `switch-client` instead of nesting `attach-session`. Outside tmux it uses `attach-session`.

## Programmatic API

Flow also exports its core modules, with generated TypeScript declarations:

```js
import {
    buildPlan,
    createTmux,
    loadConfig,
    startSession,
    stopSession,
} from "@dragunovartem99/flow";

const loaded = loadConfig({ cwd: process.cwd() });
const plan = buildPlan({ config: loaded.config, root: loaded.root });
const tmux = createTmux();

const result = startSession({ tmux, plan, detached: true });
console.log(result.session, result.created);
```

Exports: `loadConfig`, `resolveSessionName`, `validateConfig`, `buildPlan`, `createTmux`, `startSession`, `stopSession`, `initProject`, and the error classes `FlowError`, `ConfigError` and `TmuxError`.

## Development

```sh
npm ci
```

Checks run locally on commit and in CI:

- `npm run format` / `npm run format:check` (`oxfmt`)
- `npm run lint` / `npm run lint:check` (`oxlint`)
- `npm run types:check` (`tsc` checking JS via JSDoc)
- `npm test` (`vitest`, including a real tmux test on an isolated socket when tmux is available)
- `npm run build` (emits `dist/*.js` and `dist/*.d.ts`)

Releases run via Changesets and npm Trusted Publishing: merge a PR with a changeset, then merge the generated release PR to publish to npm.
