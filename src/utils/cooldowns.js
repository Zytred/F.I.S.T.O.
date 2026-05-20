const cooldowns = new Map();

function isOnCooldown(userId, command, ms) {
  const key = `${userId}-${command}`;
  const now = Date.now();

  if (cooldowns.has(key)) {
    const expire = cooldowns.get(key);
    if (now < expire) return true;
  }

  cooldowns.set(key, now + ms);
  return false;
}

module.exports = { isOnCooldown };