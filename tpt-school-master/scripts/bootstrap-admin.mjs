import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { config as loadDotEnv } from 'dotenv'
import { bootstrapInitialAdmin } from '../src/lib/bootstrap-admin.mjs'

function readHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run the bootstrap command from an interactive terminal.')
  }

  return new Promise((resolve, reject) => {
    let value = ''
    stdout.write(prompt)
    stdin.setRawMode(true)
    stdin.resume()

    const finish = (error) => {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.removeListener('data', onData)
      stdout.write('\n')
      if (error) reject(error)
      else resolve(value)
    }

    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003' || character === '\u0004') {
          finish(new Error('Bootstrap cancelled.'))
          return
        }
        if (character === '\r' || character === '\n') {
          finish()
          return
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1)
          continue
        }
        if (character >= ' ') value += character
      }
    }

    stdin.on('data', onData)
  })
}

async function main() {
  if (process.argv.length !== 2) {
    throw new Error('Do not pass credentials or other arguments; use the interactive prompts.')
  }

  loadDotEnv({ path: '.env.local' })
  const prompt = createInterface({ input: stdin, output: stdout })
  const name = (await prompt.question('Admin full name: ')).trim()
  const email = (await prompt.question('Admin email: ')).trim()
  prompt.close()

  const password = await readHidden('Admin password (minimum 12 characters): ')
  const confirmation = await readHidden('Confirm password: ')
  if (password !== confirmation) throw new Error('Passwords do not match.')

  await bootstrapInitialAdmin({
    name,
    email,
    password,
    databaseUrl: process.env.WISE_DATABASE_URL,
  })
  stdout.write('Initial Admin created. Bootstrap is permanently complete.\n')
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : 'Bootstrap failed.'
  console.error(`Admin bootstrap failed: ${message}`)
  process.exitCode = 1
})
