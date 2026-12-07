#!/usr/bin/env node
/**
 * vwb 命令行入口。
 * 只做三件事：取 argv、调 main、设置退出码。
 */
import { main } from '../src/cli.js'

const code = await main(process.argv.slice(2))
process.exitCode = code
