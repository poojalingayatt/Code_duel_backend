const { getRedisClient } = require("../config/redis");
const { config } = require("../config/env");
const logger = require("./logger");

const resolveTtl = (ttl) => {
  if (typeof ttl === "number" && ttl > 0) {
    return ttl;
  }

  const value = parseInt(config.leaderboardCacheTtl, 10);
  if (Number.isNaN(value) || value <= 0) {
    return 60;
  }

  return value;
};

const getCache = async (key) => {
  const client = getRedisClient();
  if (!client) {
    return null;
  }

  try {
    const value = await client.get(key);
    if (!value) {
      return null;
    }

    return JSON.parse(value);
  } catch (error) {
    logger.error(`Redis get error for key ${key}:`, error);
    return null;
  }
};

const setCache = async (key, value, ttlSeconds) => {
  const client = getRedisClient();
  if (!client) {
    return;
  }

  try {
    const payload = JSON.stringify(value);
    const ttl = resolveTtl(ttlSeconds);

    await client.set(key, payload, {
      EX: ttl,
    });
  } catch (error) {
    logger.error(`Redis set error for key ${key}:`, error);
  }
};

const deleteCache = async (key) => {
  const client = getRedisClient();
  if (!client) {
    return;
  }

  try {
    await client.del(key);
  } catch (error) {
    logger.error(`Redis delete error for key ${key}:`, error);
  }
};

const buildLeaderboardCacheKey = (challengeId) =>
  `leaderboard:challengeId:${challengeId}`;

const getLeaderboardCache = async (challengeId) => {
  const key = buildLeaderboardCacheKey(challengeId);
  return getCache(key);
};

const setLeaderboardCache = async (challengeId, value) => {
  const key = buildLeaderboardCacheKey(challengeId);
  await setCache(key, value);
};

const invalidateLeaderboardCache = async (challengeId) => {
  const key = buildLeaderboardCacheKey(challengeId);
  await deleteCache(key);
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
  buildLeaderboardCacheKey,
  getLeaderboardCache,
  setLeaderboardCache,
  invalidateLeaderboardCache,
};
