import { competitors } from "./competitors-data.js";
import { sortAndAssignRanks } from "./data-utils.js";

// Function to get query parameter by name from URL
function getQueryParam(name) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(name);
}

// Retrieve query parameter (name)
const targetName = getQueryParam("name");

// Flag to indicate if the competitor with the target name is found
let targetCompetitorFound = false;

// Iterate over the competitors array
for (const competitor of competitors) {
  // Check if the current competitor's name matches the target name
  if (competitor.name === targetName) {
    // Perform actions specific to the competitor with the target name
    console.log("Competitor found with name:", targetName);
    console.log("Competitor's information:", competitor);

    // Set the flag to true since the competitor is found
    targetCompetitorFound = true;

    // Use the current competitor's race, division, and gender to filter competitors
    const filteredCompetitors = competitors.filter((comp) => comp.race === competitor.race && comp.gender === competitor.gender && comp.division === competitor.division);
    const totalCompetitors = filteredCompetitors.length;

    sortAndAssignRanks(filteredCompetitors, "workoutToNumber", "rank");
    sortAndAssignRanks(filteredCompetitors, "skiErgToNumber", "skiErgRank");
    sortAndAssignRanks(filteredCompetitors, "sledPushToNumber", "sledPushRank");
    sortAndAssignRanks(filteredCompetitors, "sledPullToNumber", "sledPullRank");
    sortAndAssignRanks(filteredCompetitors, "burpeesToNumber", "burpeesRank");
    sortAndAssignRanks(filteredCompetitors, "rowToNumber", "rowRank");
    sortAndAssignRanks(filteredCompetitors, "farmersCarryToNumber", "farmersCarryRank");
    sortAndAssignRanks(filteredCompetitors, "lungesToNumber", "lungesRank");
    sortAndAssignRanks(filteredCompetitors, "wallBallsToNumber", "wallBallsRank");
    sortAndAssignRanks(filteredCompetitors, "runTotalToNumber", "runTotalRank");

    let competitorWrapper = document.createElement("div");
    const competitorsSection = document.querySelector(".competitors-data");
    competitorWrapper.classList.add("accordion-element");
    competitorWrapper.innerHTML = `
      <p>Name: ${competitor.name}</p>
      <p>Division: ${competitor.division}</p>
      <p>Gender: ${competitor.gender}</p>
      <p>Race: ${competitor.race}</p>
      <p>Age Group: ${competitor.ageGroup}</p>
      <h2>Race Results Analysis</h2>
        <div class="single-rating">
          <p><span>Overall:</span> ${competitor.rank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.workoutPercentile(totalCompetitors)}%">
            ${competitor.workout}
            <span class="rating">${Math.round(competitor.workoutPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Ski Erg (1000m):</span> ${competitor.skiErgRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.skiErgPercentile(totalCompetitors)}%">
            ${competitor.skiErg}
            <span class="rating">${Math.round(competitor.skiErgPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Sled Push (50m):</span> ${competitor.sledPushRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.sledPushPercentile(totalCompetitors)}%">
            ${competitor.sledPush}
            <span class="rating">${Math.round(competitor.sledPushPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Sled Pull (50m):</span> ${competitor.sledPullRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.sledPullPercentile(totalCompetitors)}%">
            ${competitor.sledPull}
            <span class="rating">${Math.round(competitor.sledPullPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Burpee Broad Jump (80m):</span> ${competitor.burpeesRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.burpeesPercentile(totalCompetitors)}%">
            ${competitor.burpees}
            <span class="rating">${Math.round(competitor.burpeesPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Row (1000m):</span> ${competitor.rowRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.rowPercentile(totalCompetitors)}%">
            ${competitor.row}
            <span class="rating">${Math.round(competitor.rowPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Farmers Carry (200m):</span> ${competitor.farmersCarryRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.farmersCarryPercentile(totalCompetitors)}%">
            ${competitor.farmersCarry}
            <span class="rating">${Math.round(competitor.farmersCarryPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Sandbag Lunges (100m):</span> ${competitor.lungesRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.lungesPercentile(totalCompetitors)}%">
            ${competitor.lunges}
            <span class="rating">${Math.round(competitor.lungesPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Wall Balls:</span> ${competitor.wallBallsRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.wallBallsPercentile(totalCompetitors)}%">
            ${competitor.wallBalls}
            <span class="rating">${Math.round(competitor.wallBallsPercentile(totalCompetitors))}%</span>
          </div>
        </div>
        <div class="single-rating">
          <p><span>Run Total:</span> ${competitor.runTotalRank} out of ${totalCompetitors} competitors.</p>
          <div class="rating-bar" style="width:${competitor.runTotalPercentile(totalCompetitors)}%">
            ${competitor.runTotal}
            <span class="rating">${Math.round(competitor.runTotalPercentile(totalCompetitors))}%</span>
          </div>
        </div>
      </div>
    `;
    competitorsSection.append(competitorWrapper);
  }
}
// Check if the competitor with the target name is found
if (!targetCompetitorFound) {
  console.log("Competitor with name", targetName, "not found.");
}
