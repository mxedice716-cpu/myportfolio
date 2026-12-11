const planetNames = {
  home: "Home",
  about: "About",
  projects: "Projects"
};
const totalPlanets = Object.keys(planetNames).length;
const visitedPlanets = new Set(
  (sessionStorage.getItem("visitedPlanets") || "")
    .split(",")
    .filter((planet) => planetNames[planet])
);
const currentPlanet = document.body.dataset.planet;

if (planetNames[currentPlanet]) {
  visitedPlanets.add(currentPlanet);
  sessionStorage.setItem("visitedPlanets", [...visitedPlanets].join(","));
}

const visitedCount = visitedPlanets.size;
const tourCount = document.querySelector("#tour-count");
const tourProgressCount = document.querySelector("#tour-progress-count");
const tourProgress = document.querySelector("#tour-progress");
const tourProgressFill = document.querySelector("#tour-progress-fill");
const tourMessage = document.querySelector("#tour-message");

if (tourCount) {
  tourCount.textContent = `${visitedCount} / ${totalPlanets} WORLDS`;
}

if (tourProgress && tourProgressCount && tourProgressFill && tourMessage) {
  tourProgress.setAttribute("aria-valuenow", String(visitedCount));
  tourProgressFill.style.width = `${(visitedCount / totalPlanets) * 100}%`;
  tourProgressCount.textContent = `${visitedCount} / ${totalPlanets}`;
  tourMessage.textContent = visitedCount === totalPlanets
    ? "Galaxy charted! You visited every planet and met every guide."
    : `${totalPlanets - visitedCount} ${totalPlanets - visitedCount === 1 ? "world" : "worlds"} left to explore.`;
}

document.querySelectorAll(".planet-link").forEach((link) => {
  const destination = link.dataset.destination;
  link.classList.toggle("is-visited", visitedPlanets.has(destination));
});

let isTravelling = false;
const travelAnnouncement = document.querySelector("#travel-announcement");
document.querySelectorAll("a[data-destination]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (
      isTravelling ||
      link.dataset.destination === currentPlanet ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    isTravelling = true;
    document.body.classList.add("space-travel");
    if (travelAnnouncement) {
      travelAnnouncement.textContent = `Launching toward ${planetNames[link.dataset.destination]} planet.`;
    }
    window.setTimeout(() => {
      window.location.assign(link.href);
    }, 850);
  });
});

const starButtons = document.querySelectorAll(".star-button");
const guideMessage = document.querySelector("#guide-message");
const archiveDetailScreen = document.querySelector("#archive-detail-screen");
const archiveDetailTitle = document.querySelector("#archive-detail-title");
const archiveDetailText = document.querySelector(".archive-detail-text");
const archiveDetailArt = document.querySelector(".archive-detail-art");
const archiveDetailClose = document.querySelector(".archive-detail-close");
let activeStarButton = null;

starButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const opening = button.getAttribute("aria-expanded") !== "true";
    starButtons.forEach((otherButton) => {
      otherButton.setAttribute("aria-expanded", "false");
      otherButton.closest(".star-entry").classList.remove("star-is-open");
      const otherDetail = document.getElementById(otherButton.dataset.detail || otherButton.getAttribute("aria-controls"));
      if (otherDetail) otherDetail.hidden = true;
    });

    const detail = document.getElementById(button.dataset.detail || button.getAttribute("aria-controls"));
    if (!opening) {
      if (guideMessage) guideMessage.textContent = "Choose another star and I’ll tell you what it contains.";
      return;
    }

    button.setAttribute("aria-expanded", "true");
    button.closest(".star-entry").classList.add("star-is-open");
    if (!archiveDetailScreen || !archiveDetailTitle || !archiveDetailText || !archiveDetailArt) {
      if (detail) detail.hidden = false;
      if (guideMessage) guideMessage.textContent = button.dataset.guideLine;
      return;
    }

    if (!detail) return;
    activeStarButton = button;
    archiveDetailTitle.textContent = button.querySelector(".star-button-copy strong").textContent;
    const detailContent = [...detail.children].map((child) => child.cloneNode(true));
    if (button.dataset.art === "project") {
      const image = detailContent.shift();
      archiveDetailArt.replaceChildren(image);
      archiveDetailArt.removeAttribute("aria-hidden");
    } else {
      archiveDetailArt.replaceChildren(
        Object.assign(document.createElement("span"), { className: "archive-art-symbol" }),
        Object.assign(document.createElement("span"), { className: "archive-art-spark", textContent: "✦" })
      );
      archiveDetailArt.setAttribute("aria-hidden", "true");
    }
    archiveDetailText.replaceChildren(...detailContent);
    archiveDetailArt.dataset.art = button.dataset.art;
    archiveDetailScreen.hidden = false;
    guideMessage.textContent = button.dataset.guideLine;
    archiveDetailClose.focus({ preventScroll: true });
  });
});

function closeArchiveDetail() {
  if (!archiveDetailScreen || archiveDetailScreen.hidden) return;
  archiveDetailScreen.hidden = true;
  if (activeStarButton) {
    activeStarButton.setAttribute("aria-expanded", "false");
    activeStarButton.closest(".star-entry").classList.remove("star-is-open");
    activeStarButton.focus({ preventScroll: true });
  }
  activeStarButton = null;
}

if (archiveDetailClose) {
  archiveDetailClose.addEventListener("click", closeArchiveDetail);
}

if (archiveDetailScreen) {
  archiveDetailScreen.addEventListener("click", (event) => {
    if (event.target === archiveDetailScreen) closeArchiveDetail();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeArchiveDetail();
});
