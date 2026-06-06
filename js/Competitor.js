/**
 * @file Competitor.js
 * @description Defines the Competitor class used to represent a competitor's performance data and provide utility methods for time conversion and percentile calculations.
 */

class Competitor {
  constructor(name, race, division, gender, nationality, workout, ageGroup, skiErg, sledPush, sledPull, burpees, row, farmersCarry, lunges, wallBalls, runTotal) {
    this.name = name || "Unknown";
    this.race = race || "Unknown";
    this.division = division || "Unknown";
    this.gender = gender || "Unknown";
    this.nationality = nationality || "Unknown";
    this.workout = workout || "00:00:00";
    this.ageGroup = ageGroup || "Unknown";
    this.skiErg = skiErg || "00:00:00";
    this.sledPush = sledPush || "00:00:00";
    this.sledPull = sledPull || "00:00:00";
    this.burpees = burpees || "00:00:00";
    this.row = row || "00:00:00";
    this.farmersCarry = farmersCarry || "00:00:00";
    this.lunges = lunges || "00:00:00";
    this.wallBalls = wallBalls || "00:00:00";
    this.runTotal = runTotal || "00:00:00";
  }

  // Convert time string to number
  timeStringToNumber(timeString) {
    const timeComponents = timeString.split(":").map(Number);
    if (timeComponents.length !== 3 || timeComponents.some(isNaN)) {
      console.error(`Invalid time string: ${timeString}`);
      return NaN;
    }
    const [hours, minutes, seconds] = timeComponents;
    return hours * 3600 + minutes * 60 + seconds;
  }
  // Convert hyrox data from strings to numbers
  workoutToNumber() {
    return this.timeStringToNumber(this.workout);
  }
  skiErgToNumber() {
    return this.timeStringToNumber(this.skiErg);
  }
  sledPushToNumber() {
    return this.timeStringToNumber(this.sledPush);
  }
  sledPullToNumber() {
    return this.timeStringToNumber(this.sledPull);
  }
  burpeesToNumber() {
    return this.timeStringToNumber(this.burpees);
  }
  rowToNumber() {
    return this.timeStringToNumber(this.row);
  }
  farmersCarryToNumber() {
    return this.timeStringToNumber(this.farmersCarry);
  }
  lungesToNumber() {
    return this.timeStringToNumber(this.lunges);
  }
  wallBallsToNumber() {
    return this.timeStringToNumber(this.wallBalls);
  }
  runTotalToNumber() {
    return this.timeStringToNumber(this.runTotal);
  }

  /* This function determines the percentile rank of a competitor based
  on their position (rank) among a total number of competitors. */
  calculatePercentile(rank, totalCompetitors) {
    return ((totalCompetitors - rank + 1) / totalCompetitors) * 100;
  }
  /* Calculate the percentile rank for the various Hyrox stations */
  workoutPercentile(totalCompetitors) {
    return this.calculatePercentile(this.rank, totalCompetitors);
  }
  skiErgPercentile(totalCompetitors) {
    return this.calculatePercentile(this.skiErgRank, totalCompetitors);
  }
  sledPushPercentile(totalCompetitors) {
    return this.calculatePercentile(this.sledPushRank, totalCompetitors);
  }
  sledPullPercentile(totalCompetitors) {
    return this.calculatePercentile(this.sledPullRank, totalCompetitors);
  }
  burpeesPercentile(totalCompetitors) {
    return this.calculatePercentile(this.burpeesRank, totalCompetitors);
  }
  rowPercentile(totalCompetitors) {
    return this.calculatePercentile(this.rowRank, totalCompetitors);
  }
  farmersCarryPercentile(totalCompetitors) {
    return this.calculatePercentile(this.farmersCarryRank, totalCompetitors);
  }
  lungesPercentile(totalCompetitors) {
    return this.calculatePercentile(this.lungesRank, totalCompetitors);
  }
  wallBallsPercentile(totalCompetitors) {
    return this.calculatePercentile(this.wallBallsRank, totalCompetitors);
  }
  runTotalPercentile(totalCompetitors) {
    return this.calculatePercentile(this.runTotalRank, totalCompetitors);
  }
}

export default Competitor;
