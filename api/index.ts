import {createApiApp} from '../server/api-app.js';

// Disable Vercel's default body parser so express.raw() and express.json()
// receive the exact unmodified request stream (critical for webhook HMAC verification).
export const config = {
  api: {
    bodyParser: false,
  },
};

const app = createApiApp();

export default app;
