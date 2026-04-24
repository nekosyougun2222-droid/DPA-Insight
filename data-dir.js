const fs = require("fs");
const path = require("path");

const DATA_DIR = (() => {
  const env = process.env.DATA_DIR && process.env.DATA_DIR.trim();
  if (env) {
    try {
      if (!fs.existsSync(env)) {
        fs.mkdirSync(env, { recursive: true });
      }
      fs.accessSync(env, fs.constants.W_OK);
      return env;
    } catch (err) {
      console.warn(`[data-dir] DATA_DIR=${env} is not writable (${err.message}). Falling back to project directory.`);
    }
  }
  return path.join(__dirname);
})();

function dataPath(fileName) {
  return path.join(DATA_DIR, fileName);
}

module.exports = {
  DATA_DIR,
  dataPath,
};
