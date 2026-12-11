# Khadija's Universe

A no-build, browser-based portfolio adventure. Open `index.html` directly or use the existing VS Code launch configuration.

## Play

- Move with **A/D** or **←/→**.
- Jump with **W**, **↑**, or **Space**.
- Press **E** near the tree component, cottage, or boat.
- On the ocean, use **↑/↓** to steer around buoys.
- On phones and tablets, use the on-screen controls.

The three missions unlock the home, about, and projects portfolio experiences. The About and Projects links open their standalone pages.

## Personalize

Edit the portfolio content in `index.html`:

- The `home-template` contains the introduction, favorite movies, education, skills, and goals.
- The `about-template` contains the two interactive project planets.
- The `projects-template` contains the three interactive project islands.
- Matching illustrated project assets and portfolio photographs live in `assets/images/` and are used by the interactive project planets and Projects page.
- The contact address is displayed in the ending screen and standalone page footers.

The game is drawn in `js/adventure.js` on a 960×500 canvas. Layout, scene styling, and touch controls are in `css/adventure.css`. No build step or external JavaScript library is required.