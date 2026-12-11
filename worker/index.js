import { handleAi } from './ai.js';

// Static asset Worker for the GEONIX single-page app.
// /api/ai is proxied to Groq server-side so the API key never reaches the browser.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ai') {
      return handleAi(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
