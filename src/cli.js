#!/usr/bin/env node

import { runCli } from "./run-cli.js";

process.exitCode = runCli();
