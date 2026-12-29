import * as fs from 'fs'
import * as path from 'path'
import * as intaller from './installer'
import * as deps from './dependencies'
import * as fonts from './fonts'
import * as core from '@actions/core'
import * as exec from '@actions/exec'
import {validateSubscription} from './subscription'

async function run(): Promise<void> {
  try {
    await validateSubscription()

    const version = core.getInput('version')
    const filePath = core.getInput('path')

    // Fail fast if file does not exist.
    if (filePath) {
      if (!fs.existsSync(filePath)) {
        throw new Error(`File ${filePath} does not exist`)
      }
      // Check that `filePath` is a file, and that we can read it.
      fs.accessSync(filePath, fs.constants.F_OK)
      fs.accessSync(filePath, fs.constants.R_OK)
    }

    await fonts.install()
    await deps.install()
    const bin = await intaller.install(version)

    core.info('Adding VHS to PATH')
    core.addPath(path.dirname(bin))

    // Unset the CI variable to prevent Termenv from ignoring terminal ANSI
    // sequences.
    core.exportVariable('CI', '')

    // GitHub Actions support terminal true colors, so we can enable it.
    core.exportVariable('COLORTERM', 'truecolor')

    if (filePath) {
      core.info('Running VHS')
      // Pass the path as a single argument, so spaces or flags in it are not
      // split into separate vhs arguments.
      await exec.exec(bin, [filePath])
    }
  } catch (error) {
    if (error instanceof Error) core.setFailed(error.message)
  }
}

run()
