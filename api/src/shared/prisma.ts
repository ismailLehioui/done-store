import { PrismaClient } from '@prisma/client'
import '../config' // loads .env before the database URL is read

/**
 * Same variable as `datasource db` in schema.prisma. A small connection pool is enforced unless the URL
 * already sets one: Prisma's default (2 x CPU cores + 1) can exceed the few connections a free
 * PostgreSQL plan accepts, because Node may see the host's cores on Render.
 * Tune with PRISMA_CONNECTION_LIMIT / PRISMA_POOL_TIMEOUT (seconds) without touching DATABASE_PROD_URL.
 */
const withPoolSettings = (rawUrl?: string): string | undefined => {
    if (!rawUrl) return undefined
    try {
        const url = new URL(rawUrl)
        if (!url.searchParams.has('connection_limit')) {
            url.searchParams.set('connection_limit', process.env.PRISMA_CONNECTION_LIMIT || '5')
        }
        if (!url.searchParams.has('pool_timeout')) {
            url.searchParams.set('pool_timeout', process.env.PRISMA_POOL_TIMEOUT || '20')
        }
        return url.toString()
    } catch {
        return rawUrl // not a parseable URL: let Prisma report it as usual
    }
}

const databaseUrl = withPoolSettings(process.env.DATABASE_PROD_URL)

/** The only PrismaClient of the API process: import it, never create another one. */
const prisma = new PrismaClient({
    errorFormat: 'minimal',
    ...(databaseUrl && { datasources: { db: { url: databaseUrl } } }),
})

export default prisma;
