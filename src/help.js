export const HELP_TEXT = `flow — declarative tmux sessions for web development

Usage:
  flow [up] [options]      Create (if needed) and attach to a session
  flow init [options]      Create a starter .flow.json (and add npm run flow script)
  flow config [options]    Print the resolved session plan as JSON (dry run)
  flow kill [options]      Kill the project's tmux session
  flow --help | --version

Options:
  -c, --config <path>      Path to a config file (default: search .flow.json,
                           flow.config.json or package.json#flow upwards)
  -s, --session <name>     Override the session name
  -d, --detached           Create the session without attaching
      --fresh              Kill an existing session and recreate it from config
      --force              Overwrite an existing config file (with flow init)
  -h, --help               Show this help
  -v, --version            Print package version

Config example (.flow.json supports // and /* */ comments):
  {
    "session": "my-app",
    "windows": [
      { "name": "dev", "command": "npm run dev" },
      { "name": "nvim", "command": "nvim ." },
      { "name": "pi", "command": "pi" },
      { "name": "work", "layout": "main-vertical", "panes": [
        { "command": "npm test -- --watch" },
        { "command": "git status", "split": "vertical", "size": 30 }
      ] }
    ]
  }

Without a config file, flow opens dev (npm run dev, if package.json has a dev
script), nvim and pi windows in that order in the current directory.`;
