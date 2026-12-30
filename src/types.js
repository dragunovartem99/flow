/** @typedef {Record<string, string>} Env */

/** @typedef {{ command?: string, cwd?: string, env?: Env, split?: "horizontal" | "vertical", size?: number }} RawPane */

/** @typedef {{ name?: string, command?: string, cwd?: string, env?: Env, layout?: string, panes?: RawPane[] }} RawWindow */

/** @typedef {{ session?: string, root?: string, windows?: RawWindow[] }} RawConfig */

/** @typedef {{ command?: string, cwd: string, env: Env, split: "horizontal" | "vertical", size?: number }} Pane */

/** @typedef {{ name: string, layout?: string, panes: Pane[] }} WindowPlan */

/** @typedef {{ session: string, root: string, windows: WindowPlan[] }} SessionPlan */

/** @typedef {{ config: RawConfig, root: string, filePath: string | null }} LoadedConfig */

/** @typedef {{ socket?: string, env?: NodeJS.ProcessEnv }} TmuxOptions */

/** @typedef {(args: string[], options?: { inherit?: boolean, allowFailure?: boolean }) => { status: number, stdout: string }} RunTmux */

/** @typedef {{ sessionId: string, windowId: string, paneId: string }} CreatedSession */

/** @typedef {{ windowId: string, paneId: string }} CreatedWindow */

/** @typedef {{ run: RunTmux, hasSession: (session: string) => boolean, killSession: (session: string) => void, newSession: (options: { session: string, name: string, cwd: string, env?: Env }) => CreatedSession, newWindow: (options: { sessionId: string, name: string, cwd: string, env?: Env }) => CreatedWindow, splitWindow: (options: { windowId: string, pane: Pane }) => string, sendCommand: (paneId: string, command?: string) => void, selectLayout: (windowId: string, layout: string) => void, selectWindow: (windowId: string) => void, attach: (session: string, options?: { switchClient?: boolean }) => number }} TmuxClient */

/** @typedef {{ write: (chunk: string) => unknown }} Writer */

/** @typedef {{ argv?: string[], cwd?: string, env?: NodeJS.ProcessEnv, stdout?: Writer, stderr?: Writer, tmux?: TmuxClient }} RunCliInput */

/** @typedef {{ cwd: string, stdout: Writer, stderr: Writer, tmux?: TmuxClient, env: NodeJS.ProcessEnv }} CommandContext */

/** @typedef {Record<string, string | boolean | undefined>} CliOptions */

/** @typedef {(options: CliOptions, context: CommandContext) => number} InitHandler */

/** @typedef {(loaded: LoadedConfig, context: CommandContext) => number} LoadedHandler */

/** @typedef {(loaded: LoadedConfig, options: CliOptions, context: CommandContext) => number} UpHandler */

/** @typedef {(options: { tmux: TmuxClient, plan: SessionPlan, fresh?: boolean, detached?: boolean, switchClient?: boolean }) => { session: string, created: boolean, attached: boolean, exitCode: number }} StartSessionFn */

/** @typedef {(options: { tmux: TmuxClient, session: string }) => boolean} StopSessionFn */

export const TYPES_MODULE = true;
