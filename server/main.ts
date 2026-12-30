// node server/main.ts, with Node 24. DATA is the folder for the database, PORT where it listens on this machine.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { api } from './api.ts'
import { Shelf } from './shelf.ts'

const { DATA = 'server/data', PORT = '8787' } = process.env
mkdirSync(DATA, { recursive: true })
const shelf = new Shelf(join(DATA, 'progress.sqlite'))
shelf.tidy()
setInterval(() => shelf.tidy(), 86_400_000).unref()

const server = api(shelf).listen(Number(PORT), '127.0.0.1', () => console.log(`Sync listens on ${PORT}, database in ${DATA}`))

for (const signal of ['SIGTERM', 'SIGINT'] as const)
  process.on(signal, () => {
    server.close(() => {
      shelf.close()
      process.exit(0)
    })
    server.closeIdleConnections()
  })
