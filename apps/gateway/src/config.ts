import { ConfigError, loadConfig, type Config } from "./load-config.js";

function load(): Config {
  try {
    return loadConfig(process.env);
  } catch (err) {
    if (err instanceof ConfigError) {
      console.error(err.message);
      process.exit(1);
    }
    throw err;
  }
}

/** The only place environment variables are read. Import this; never use process.env elsewhere. */
export const config: Config = load();
