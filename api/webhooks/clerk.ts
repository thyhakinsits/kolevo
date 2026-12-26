import {createApiApp} from '../../server/api-app.js';

// Disable Vercel's default body parser so Svix HMAC-SHA256 verification
// runs over the exact raw JSON bytes received from Clerk.
export const config = {
  api: {
    bodyParser: false,
  },
};

const app = createApiApp();

export default app;
