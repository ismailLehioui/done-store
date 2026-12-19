import { Server } from 'http';
import app from "./app";
import config from './config';
import prisma from './shared/prisma';

async function bootstrap() {
    const server: Server = app.listen(config.port, () => {
        console.log(`Server running on port ${config.port}`);
    });

    // Drop requests stuck longer than 60 s (uploads included) instead of Node's 5-minute default.
    server.requestTimeout = 60_000;

    let shuttingDown = false;

    /** Stops accepting requests, lets running ones finish, closes the DB pool, then exits. */
    const shutdown = (reason: string, exitCode: number) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`${reason}: shutting down`);

        // never hang a deploy: force exit if open connections keep the server alive
        const forceExit = setTimeout(() => process.exit(exitCode), 10_000);
        forceExit.unref();

        server.close(async () => {
            await prisma.$disconnect().catch(() => undefined);
            console.log('Server closed');
            process.exit(exitCode);
        });
    };

    // the process state is unknown after these: exit (Render restarts the service)
    process.on('uncaughtException', (error) => {
        console.error('Uncaught exception', error);
        shutdown('uncaughtException', 1);
    });
    process.on('unhandledRejection', (reason) => {
        console.error('Unhandled rejection', reason);
        shutdown('unhandledRejection', 1);
    });

    // Render sends SIGTERM on every deploy/restart; Ctrl+C sends SIGINT locally
    process.on('SIGTERM', () => shutdown('SIGTERM', 0));
    process.on('SIGINT', () => shutdown('SIGINT', 0));
}

bootstrap();
