#!/usr/bin/env node
/* Capture final desktop/mobile screenshots of a real play session. */
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const runtime = join(process.env.HOME || '', '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')

const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
if (!url || !output) {
  console.error('Set CAPTURE_URL and CAPTURE_DIR.')
  process.exit(1)
}
mkdirSync(output, { recursive: true })

const configFile = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json')
const config = existsSync(configFile)
  ? JSON.parse(readFileSync(configFile, 'utf8'))
  : { browser: { launchOptions: {} } }
if (process.platform === 'linux' && existsSync(join(runtime, 'display'))) {
  process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
}

const transient = error => {
  error.exitCode = 75
  return error
}

let browser
let exitCode = 0

try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
    .catch(error => { throw transient(error) })

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } })
      .catch(error => { throw transient(error) })
    page.setDefaultTimeout(15000)
    const failures = []
    page.on('pageerror', error => { console.error(error.message); failures.push(error.message) })
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) {
        failures.push(`HTTP ${response.status()}: ${response.url()}`)
      }
    })

    const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
      .catch(error => { throw transient(error) })
    if (!response?.ok()) {
      const temporary = !response || [408, 429, 500, 502, 503, 504].includes(response.status())
      throw Object.assign(new Error(`HTTP ${response?.status()} loading preview`), { exitCode: temporary ? 75 : 1 })
    }

    try {
      await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 15000 })
      const click = async selector => {
        const locator = page.locator(selector).first()
        await locator.waitFor({ state: 'visible', timeout: 12000 })
        await locator.click({ timeout: 12000 })
      }

      await click('#btn-new')
      await page.locator('#screen-intro.is-active').waitFor({ state: 'visible' })
      await click('#btn-intro-go')
      await page.locator('#screen-surface.is-active').waitFor({ state: 'visible' })
      await page.waitForTimeout(450)
      await click('[data-node="ruins"]')
      await page.locator('#screen-battle.is-active').waitFor({ state: 'visible' })
      await page.waitForTimeout(1900)

      const attack = page.locator('[data-act="attack"]')
      const waitPlayerTurn = async () => {
        for (let i = 0; i < 90; i++) {
          const ready = await page.evaluate(() => {
            const button = document.querySelector('[data-act="attack"]')
            const wait = document.querySelector('#battle-wait')
            return !!button && !button.disabled && !!wait && wait.classList.contains('is-hidden')
          }).catch(() => false)
          if (ready) return true
          await page.waitForTimeout(150)
        }
        return false
      }

      if (await waitPlayerTurn()) {
        await attack.click({ timeout: 8000 })
        await waitPlayerTurn()
        await page.waitForTimeout(220)
      }
      console.log(`  player turn ready: ${await page.evaluate(() => {
        const button = document.querySelector('[data-act="attack"]')
        const wait = document.querySelector('#battle-wait')
        return !!button && !button.disabled && !!wait && wait.classList.contains('is-hidden')
      }).catch(() => false)}`)

      await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 })
        .catch(error => {
          if (error.name === 'TimeoutError' || !browser.isConnected()) transient(error)
          throw error
        })
      console.log(`Captured ${name} at ${width}x${height}`)
    } catch (error) {
      if (error.exitCode === 75) throw error
      console.error(`${name} capture failed: ${error.message}`)
      exitCode = 1
    }

    if (failures.length) {
      console.error(`${name} page failed: ${failures.join('; ')}`)
      exitCode = 1
    }
    await page.close().catch(() => {})
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  await browser?.close().catch(error => {
    console.error(error)
    if (!exitCode) exitCode = 75
  })
}

process.exitCode = exitCode
