import { DB_PORT } from '../../scripts/ports.mjs';
import { startServer } from './local';

/** A server of their own, so the app's tests can run beside these. */
export default () => startServer(DB_PORT + 10);
