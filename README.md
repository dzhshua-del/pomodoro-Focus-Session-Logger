# Pomodoro Focus Session Logger

A lightweight, clean web application built with vanilla **HTML, CSS, and JavaScript** that combines a customizable Pomodoro timer with an automatic focus session logger. Track your work intervals, manage short and long breaks, and keep a record of your daily productivity right in your browser.

 
## Features

* **Customizable Timer:** Switch between **Focus (25m)**, **Short Break (5m)**, and **Long Break (15m)** modes, or adjust the durations to fit your workflow.
* **Session Controls:** Start, pause, reset, and skip intervals with a single click.
* **Automatic Session Logging:** Every completed focus session is automatically recorded with a timestamp, task/label name, and duration.
* **Persistent Storage:** Uses the browser's `localStorage` so your session history stays intact even after refreshing or closing the tab.
* **Responsive Design:** Works smoothly on both desktop and mobile screens.
* **Zero Dependencies:** Built entirely with standard HTML5, CSS3, and ES6+ JavaScript—no frameworks or build steps required.

---

## Tech Stack

* **HTML5** – Semantic structure and layout.
* **CSS3** – Styling, Flexbox/Grid layout, and responsive design.
* **JavaScript (ES6+)** – Timer logic, DOM manipulation, and `localStorage` persistence.

---

## Project Structure

```text
pomodoro-focus-logger/
├── index.html      # Main application markup
├── style.css       # Styling and layout
├── script.js       # Timer state, audio/alerts, and logging logic
└── README.md       # Project documentation
