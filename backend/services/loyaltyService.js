const User = require("../models/User");

const MEMBERSHIP_THRESHOLDS = [
  { tier: "platinum", minSpent: 10000000 },
  { tier: "gold", minSpent: 5000000 },
  { tier: "silver", minSpent: 2000000 },
  { tier: "member", minSpent: 0 },
];

function resolveMembershipTier(totalSpent = 0) {
  const spent = Math.max(0, Number(totalSpent) || 0);
  const matched = MEMBERSHIP_THRESHOLDS.find((item) => spent >= item.minSpent);
  return matched ? matched.tier : "member";
}

async function adjustUserLoyaltyAndSpending({ userId, deltaSpent = 0, deltaPoints = 0 }) {
  if (!userId) return null;

  const user = await User.findById(userId).select("loyaltyPoints totalSpent membershipTier");
  if (!user) return null;

  const nextTotalSpent = Math.max(0, (user.totalSpent || 0) + (Number(deltaSpent) || 0));
  const nextLoyaltyPoints = Math.max(0, (user.loyaltyPoints || 0) + (Number(deltaPoints) || 0));
  const nextTier = resolveMembershipTier(nextTotalSpent);

  user.totalSpent = nextTotalSpent;
  user.loyaltyPoints = nextLoyaltyPoints;
  user.membershipTier = nextTier;
  await user.save();

  return user;
}

module.exports = {
  MEMBERSHIP_THRESHOLDS,
  resolveMembershipTier,
  adjustUserLoyaltyAndSpending,
};
