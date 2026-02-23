export const rules = {
  // （A and D) or C - You win if you draw a coloured ball from both high and low, or medium-low
  rule1: {
    description: "(high AND low) OR mediumLow",
    evaluate: (draws, { highKey, lowKey, medLowKey }) =>
      (draws[highKey] !== 'lightgrey' && draws[lowKey] !== 'lightgrey') || draws[medLowKey] !== 'lightgrey'
  },

  // (A or D) and C - You win if you draw a coloured ball from high or low, and also from medium-low
  rule2: {
    description: "(high OR low) AND mediumLow",
    evaluate: (draws, { highKey, lowKey, medLowKey }) =>
      (draws[highKey] !== 'lightgrey' || draws[lowKey] !== 'lightgrey') && draws[medLowKey] !== 'lightgrey'
  },

  // A and B and D - You win if you draw a coloured ball from high, medium-high, and low
  rule3: {
    description: "high AND mediumHigh AND low",
    evaluate: (draws, { highKey, medHighKey, lowKey }) =>
      draws[highKey] !== 'lightgrey' && draws[medHighKey] !== 'lightgrey' && draws[lowKey] !== 'lightgrey'
  },

// A AND (B or C or D) - You win if you draw a coloured ball from high AND at least one of mediumHigh, mediumLow, or low
  rule4: {
    description: "high AND at least one of (mediumHigh, mediumLow, or low)",
    evaluate: (draws, { highKey, medHighKey, medLowKey, lowKey }) =>
      draws[highKey] !== 'lightgrey' &&
      [draws[medHighKey], draws[medLowKey], draws[lowKey]].filter(c => c !== 'lightgrey').length >= 1
  },

  // Exactly one of A or C or D - You win if you draw exactly one coloured ball from high, mediumLow, or low
  rule5: {
    description: "Exactly one of high, mediumLow, or low",
    evaluate: (draws, { highKey, medLowKey, lowKey }) => {
      const count = [draws[highKey], draws[medLowKey], draws[lowKey]].filter(c => c !== 'lightgrey').length;
      return count === 1;
    }
  },

  // A XOR D - You win if you draw a coloured ball from either high OR low, but not both
  rule6: {
    description: "high XOR low",
    evaluate: (draws, { highKey, lowKey }) =>
      (draws[highKey] !== 'lightgrey') !== (draws[lowKey] !== 'lightgrey')
  }
};