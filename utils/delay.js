// utils/delay.js
module.exports = function smartDelay(minOrFixed = 5000, maybeMax) {
  // fixed delay if only one number provided OR maybeMax === null/undefined
  if (typeof maybeMax === 'undefined' || maybeMax === null) {
    const ms = Number(minOrFixed) || 0;
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  const min = Number(minOrFixed) || 0;
  const max = Number(maybeMax) || min;
  const delayMs = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => setTimeout(resolve, delayMs));
};
