const { createClient } = require("redis");
const logger = require("../utils/logger");
const { config } = require("./env");

let redisClient = null;

const getRedisClient = () => {
  if (!config.redisUrl) {
    return null;
  }

  if (!redisClient) {
    redisClient = createClient({
      url: config.redisUrl,
    });

    redisClient.on("error", (error) => {
      logger.error("Redis client error:", error);
    });

    redisClient.connect().catch((error) => {
      logger.error("Failed to connect to Redis:", error);
    });
  }

  return redisClient;
};

module.exports = {
  getRedisClient,
};
