const { prisma } = require("../config/prisma");
const logger = require("../utils/logger");
const {
  getLeaderboardCache,
  setLeaderboardCache,
} = require("../utils/cache");

const getChallengeLeaderboard = async (challengeId) => {
  const cached = await getLeaderboardCache(challengeId);
  if (cached) {
    logger.debug(`Leaderboard cache hit for challenge ${challengeId}`);
    return cached;
  }

  logger.debug(`Leaderboard cache miss for challenge ${challengeId}`);

  const members = await prisma.challengeMember.findMany({
    where: {
      challengeId,
      isActive: true,
    },
    include: {
      user: {
        select: {
          username: true,
          leetcodeUsername: true,
        },
      },
    },
    orderBy: [
      { currentStreak: "desc" },
      { longestStreak: "desc" },
      { totalPenalties: "asc" },
    ],
  });

  if (members.length === 0) {
    return [];
  }

  const memberIds = members.map((member) => member.id);

  const dailyResults = await prisma.dailyResult.findMany({
    where: {
      memberId: {
        in: memberIds,
      },
    },
  });

  const resultsByMemberId = {};

  for (let index = 0; index < dailyResults.length; index += 1) {
    const result = dailyResults[index];
    const memberId = result.memberId;

    if (!resultsByMemberId[memberId]) {
      resultsByMemberId[memberId] = [];
    }

    resultsByMemberId[memberId].push(result);
  }

  const leaderboard = members.map((member) => {
    const results = resultsByMemberId[member.id] || [];

    const totalDays = results.length;
    const completedDays = results.filter((result) => result.completed).length;
    const completionRate =
      totalDays > 0 ? (completedDays / totalDays) * 100 : 0;

    return {
      username: member.user.username,
      leetcodeUsername: member.user.leetcodeUsername,
      currentStreak: member.currentStreak,
      longestStreak: member.longestStreak,
      totalPenalties: member.totalPenalties,
      completedDays,
      totalDays,
      completionRate: completionRate.toFixed(2),
    };
  });

  await setLeaderboardCache(challengeId, leaderboard);

  return leaderboard;
};

module.exports = {
  getChallengeLeaderboard,
};
