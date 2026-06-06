/**
 * @file competitor-display.js
 * @description Filters and displays competitor data based on user-selected criteria.
 * @requires competitors-data.js - Contains the competitor data.
 * @requires data-utils.js - Utility functions for sorting and ranking competitors.
 */

import { competitors } from "./competitors-data.js";
import { sortAndAssignRanks } from "./data-utils.js";

let debounceTimer;
let totalDisplayedCompetitors = 0; // Variable to store the total number of competitors displayed
// Function to update the total displayed competitors count
function updateTotalCompetitors(total) {
  const searchResultsInfoSection = document.querySelector(".competitors-search-results-info");
  searchResultsInfoSection.innerHTML = `${total} Results`;
}

// Function to filter competitors by name
function filterByName() {
  clearTimeout(debounceTimer); // Clear previous timer

  debounceTimer = setTimeout(() => {
    const searchInput = document.getElementById("search-input").value.trim().toLowerCase();
    const competitors = document.querySelectorAll(".competitor-name");

    competitors.forEach((competitor) => {
      const name = competitor.textContent.trim().toLowerCase();
      if (name.includes(searchInput)) {
        // Show the competitor if the name matches the search input
        competitor.closest(".accordion-element").style.display = "block";
      } else {
        // Hide the competitor if the name doesn't match the search input
        competitor.closest(".accordion-element").style.display = "none";
      }
    });
    // Update the total displayed competitors count
    const visibleCompetitors = document.querySelectorAll(".accordion-element[style='display: block;']");
    totalDisplayedCompetitors = visibleCompetitors.length;
    updateTotalCompetitors(totalDisplayedCompetitors);
  }, 600); // Wait for 300ms before executing the filtering logic
}

// Function to clear the name search
function clearNameSearch() {
  document.getElementById("search-input").value = ""; // Clear the search input field
  filterByName(); // Trigger the name search to update the competitor list
}

// Event listeners for changes in the other filters
document.getElementById("competitor-type").addEventListener("change", clearNameSearch);
document.getElementById("age-group").addEventListener("change", clearNameSearch);
document.getElementById("gender").addEventListener("change", clearNameSearch);
document.getElementById("race").addEventListener("change", clearNameSearch);
document.getElementById("sort-by").addEventListener("change", clearNameSearch);

// Event listener for changes in the search input field
document.getElementById("search-input").addEventListener("input", filterByName);

// Function to filter competitors based on selected criteria
function filterCompetitors() {
  const competitorType = document.getElementById("competitor-type").value;
  const ageGroup = document.getElementById("age-group").value;
  const gender = document.getElementById("gender").value;
  const race = document.getElementById("race").value;
  const sortBy = document.getElementById("sort-by").value; // Get the current sort-by value
  const filterElement = document.querySelector(".filter");
  const competitorsSection = document.querySelector(".competitors-data");
  // Remove existing classes and add the current sort-by value as a class
  filterElement.className = "filter";
  competitorsSection.className = "competitors-data"; // Reset the classes
  competitorsSection.classList.add(sortBy); // Add the current sort-by value as a class

  let filteredCompetitors;

  // Remove existing classes
  filterElement.className = "filter";

  const proCompetitors = competitors.filter((competitor) => competitor.division === "pro");
  const openCompetitors = competitors.filter((competitor) => competitor.division === "open");
  const doublesCompetitors = competitors.filter((competitor) => competitor.division === "doubles");
  const relayCompetitors = competitors.filter((competitor) => competitor.division === "relay");
  if (competitorType === "pro") {
    filteredCompetitors = proCompetitors;
    filterElement.classList.add("pro-competitors");
  } else if (competitorType === "relay") {
    filteredCompetitors = relayCompetitors;
    filterElement.classList.add("relay-competitors");
  } else if (competitorType === "open") {
    filteredCompetitors = openCompetitors;
    filterElement.classList.add("open-competitors");
  } else if (competitorType === "doubles") {
    filteredCompetitors = doublesCompetitors;
    filterElement.classList.add("doubles-competitors");
  }

  if (race !== "all") {
    filteredCompetitors = filteredCompetitors.filter((competitor) => competitor.race === race);
    const raceNameNoSpaces = race.replace(" ", "-");
    filterElement.classList.add(`${raceNameNoSpaces}-race`);
  }

  if (ageGroup !== "all") {
    filteredCompetitors = filteredCompetitors.filter((competitor) => competitor.ageGroup === ageGroup);
    filterElement.classList.add(`${ageGroup}-age-group`);
  }

  if (gender !== "all") {
    filteredCompetitors = filteredCompetitors.filter((competitor) => competitor.gender === gender);
    filterElement.classList.add(`${gender}-gender`);
  }

  // Re-run sortAndAssignRanks for the filtered competitors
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

  totalDisplayedCompetitors = filteredCompetitors.length; // Update the total displayed competitors
  displayCompetitors(filteredCompetitors);
}

// Function to display competitors
function displayCompetitors(competitors) {
  const searchResultsInfoSection = document.querySelector(".competitors-search-results-info");
  searchResultsInfoSection.innerHTML = `${totalDisplayedCompetitors} Results`;
  const competitorsSection = document.querySelector(".competitors-data");
  const sortBy = document.getElementById("sort-by").value;
  competitorsSection.innerHTML = ""; // Clear the existing competitors

  const totalCompetitors = competitors.length;
  const sortedByRank = competitors.slice().sort((a, b) => a[sortBy] - b[sortBy]);
  let counter = 0;

  sortedByRank.forEach((competitor) => {
    counter++;
    let competitorWrapper = document.createElement("div");
    competitorWrapper.classList.add("accordion-element");
    competitorWrapper.innerHTML = `
      <div class="competitor-basic-info accordion-header" id="competitor-basic-info-${counter}">
        <span class="accordion-header-overall">${competitor.rank}</span>
        <span class="accordion-header-ski-erg">${competitor.skiErgRank}</span>
        <span class="accordion-header-sled-push">${competitor.sledPushRank}</span>
        <span class="accordion-header-sled-pull">${competitor.sledPullRank}</span>
        <span class="accordion-header-burpees">${competitor.burpeesRank}</span>
        <span class="accordion-header-row">${competitor.rowRank}</span>
        <span class="accordion-header-farmers-carry">${competitor.farmersCarryRank}</span>
        <span class="accordion-header-lunges">${competitor.lungesRank}</span>
        <span class="accordion-header-wall-balls">${competitor.wallBallsRank}</span>
        <span class="accordion-header-run-total">${competitor.runTotalRank}</span>
        <span class="competitor-name"><img class="country-flag" src="img/countries/${competitor.nationality}.png"> ${competitor.name}</span>
        <div class="overall-time">
          <span class="accordion-header-overall">${competitor.workout}</span>
          <span class="accordion-header-ski-erg">${competitor.skiErg}</span>
          <span class="accordion-header-sled-push">${competitor.sledPush}</span>
          <span class="accordion-header-sled-pull">${competitor.sledPull}</span>
          <span class="accordion-header-burpees">${competitor.burpees}</span>
          <span class="accordion-header-row">${competitor.row}</span>
          <span class="accordion-header-farmers-carry">${competitor.farmersCarry}</span>
          <span class="accordion-header-lunges">${competitor.lunges}</span>
          <span class="accordion-header-wall-balls">${competitor.wallBalls}</span>
          <span class="accordion-header-run-total">${competitor.runTotal}</span>
          <i class="fa-solid fa-circle-plus"></i>
          <i class="fa-solid fa-circle-minus d-none"></i>
        </div>
      </div>
      <div class="accordion-inner d-none" id="accordion-inner-${counter}">
        <h2>Race Results Analysis</h2>
        <p class="rating-more-info"><a href="more-info.html?name=${encodeURIComponent(competitor.name)}">
        <i class="fa-solid fa-square-arrow-up-right"></i> Competitor Data Breakdown</a></p>
        <p><em>*Total Competitors: ${totalCompetitors}</em></p>
          <div class="single-rating">
            <p><span>Overall:</span> ${competitor.rank}</p>
            <div class="rating-bar" style="width:${competitor.workoutPercentile(totalCompetitors)}%">
              ${competitor.workout}
              <span class="rating">${Math.round(competitor.workoutPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Ski Erg (1000m):</span> ${competitor.skiErgRank}</p>
            <div class="rating-bar" style="width:${competitor.skiErgPercentile(totalCompetitors)}%">
              ${competitor.skiErg}
              <span class="rating">${Math.round(competitor.skiErgPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Sled Push (50m):</span> ${competitor.sledPushRank}</p>
            <div class="rating-bar" style="width:${competitor.sledPushPercentile(totalCompetitors)}%">
              ${competitor.sledPush}
              <span class="rating">${Math.round(competitor.sledPushPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Sled Pull (50m):</span> ${competitor.sledPullRank}</p>
            <div class="rating-bar" style="width:${competitor.sledPullPercentile(totalCompetitors)}%">
              ${competitor.sledPull}
              <span class="rating">${Math.round(competitor.sledPullPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Burpee Broad Jump (80m):</span> ${competitor.burpeesRank}</p>
            <div class="rating-bar" style="width:${competitor.burpeesPercentile(totalCompetitors)}%">
              ${competitor.burpees}
              <span class="rating">${Math.round(competitor.burpeesPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Row (1000m):</span> ${competitor.rowRank}</p>
            <div class="rating-bar" style="width:${competitor.rowPercentile(totalCompetitors)}%">
              ${competitor.row}
              <span class="rating">${Math.round(competitor.rowPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Farmers Carry (200m):</span> ${competitor.farmersCarryRank}</p>
            <div class="rating-bar" style="width:${competitor.farmersCarryPercentile(totalCompetitors)}%">
              ${competitor.farmersCarry}
              <span class="rating">${Math.round(competitor.farmersCarryPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Sandbag Lunges (100m):</span> ${competitor.lungesRank}</p>
            <div class="rating-bar" style="width:${competitor.lungesPercentile(totalCompetitors)}%">
              ${competitor.lunges}
              <span class="rating">${Math.round(competitor.lungesPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Wall Balls:</span> ${competitor.wallBallsRank}</p>
            <div class="rating-bar" style="width:${competitor.wallBallsPercentile(totalCompetitors)}%">
              ${competitor.wallBalls}
              <span class="rating">${Math.round(competitor.wallBallsPercentile(totalCompetitors))}%</span>
            </div>
          </div>
          <div class="single-rating">
            <p><span>Run Total:</span> ${competitor.runTotalRank}</p>
            <div class="rating-bar" style="width:${competitor.runTotalPercentile(totalCompetitors)}%">
              ${competitor.runTotal}
              <span class="rating">${Math.round(competitor.runTotalPercentile(totalCompetitors))}%</span>
            </div>
          </div>
        </div>
      </div>
    `;
    competitorsSection.append(competitorWrapper);
  });
}

// Event listeners for dropdown changes
document.getElementById("competitor-type").addEventListener("change", filterCompetitors);
document.getElementById("age-group").addEventListener("change", filterCompetitors);
document.getElementById("gender").addEventListener("change", filterCompetitors);
document.getElementById("race").addEventListener("change", filterCompetitors);
document.getElementById("sort-by").addEventListener("change", filterCompetitors);

// Initially display pro competitors
filterCompetitors();
