/**
 * @file data-utils.js
 * @description Utility functions for filtering and sorting competitor data.
 * @date 2024-06-15
 */

/* Sorts the array of competitors based on a specified metric (i.e. overall workoutime, sled push, burpees, etc.) and assigns ranks to each competitor. */
export const sortAndAssignRanks = (competitors, metricToNumber, rankKey) => {
  // Sort
  const sortedCompetitors = competitors.slice().sort((a, b) => {
    const metricA = a[metricToNumber]();
    const metricB = b[metricToNumber]();
    return metricA - metricB;
  });
  // Rank
  let currentRank = 1; // Initialize rank counter
  sortedCompetitors.forEach((competitor, index) => {
    // Check if the metric value of the current competitor is different from the previous one
    if (index > 0 && sortedCompetitors[index - 1][metricToNumber]() !== competitor[metricToNumber]()) {
      // Update the rank if the metric value has changed
      currentRank = index + 1;
    }
    // Assign the current rank to the competitor
    competitor[rankKey] = currentRank;
  });
};
