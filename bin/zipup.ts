#!/usr/bin/env node

import { spawn } from 'node:child_process'
import * as fs from 'node:fs'
import * as path from 'node:path'

import { glob } from 'glob'
import sevenZip from '7zip-bin-full'
import { version } from '../build'
import { root } from './find-root'

const [, , source, target, ...exclude] = process.argv
const excludes = exclude.map(ext => ext.toLowerCase())

if (!source) {
  console.info('zipup <source> <target> ...<exclude patterns>')
  process.exit(1)
}

const xpi = path.join(root, 'xpi', `${target}-${version}.xpi`)
console.log(`creating ${xpi}`) // eslint-disable-line no-console
if (fs.existsSync(xpi)) fs.unlinkSync(xpi)
if (!fs.existsSync(path.dirname(xpi))) fs.mkdirSync(path.dirname(xpi))

/** Creates a compressed XPI from the source tree, excluding matching suffixes. */
async function main() {
  const build = path.join(root, source)
  let files = await glob('**/*', {
    nodir: true,
    cwd: build,
  })
  files = files.filter(file => !excludes.find(ext => file.toLowerCase().endsWith(ext)))

  const xpi = path.join(root, 'xpi', `${target}-${version}.xpi`)
  await new Promise<void>((resolve, reject) => {
    const process = spawn(sevenZip.path7z, ['a', '-tzip', '-mx=9', xpi, ...files], {
      cwd: build,
      stdio: 'ignore',
    })

    process.once('error', reject)
    process.once('close', code => {
      if (code === 0) resolve()
      else reject(new Error(`7-Zip exited with code ${code}`))
    })
  })

  console.log(`${fs.statSync(xpi).size} total bytes`)
}

main().catch(err => {
  console.log(err)
  process.exit(1)
})
