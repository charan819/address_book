// During development, the Angular dev server (port 4200) forwards every /api request
// to the backend. The browser thinks it's all one website, so cookies "just work"
// and no CORS setup is needed.
export default {
  '/api': {
    target: process.env.API_URL || 'http://localhost:5000',
    secure: false,
  },
};
