// Tailwind loads this from tailwind.css. Studio needs every motion in the page's CSS, but only in `next dev`.
const path = require('node:path');

module.exports = {
  handler() {},
  config: process.env.NODE_ENV === 'development' ? { content: [path.join(__dirname, 'every-class.txt')] } : {},
};
