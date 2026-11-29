# GATHERLY
### Events & Workshops Registration Portal

**Name:** Shreya Shukla  
**Roll No.:** 202610101050030
**Github Link:** https://github.com/shreyaishere/Gatherly--Event-workshop-registration-portal.git
**Project:** Gatherly – Events & Workshops Registration Portal  
**Project Type:** Individual Software Project  
**Technologies:** HTML5, CSS3, JavaScript (ES6+), jQuery, JSON

## ABOUT

Gatherly is a browser-based Events & Workshops Registration Portal designed to help users explore upcoming events and workshops, view event details, and register online. It provides a simple and responsive interface where users can search, filter, and sort events and manage their registrations.

The project uses HTML, CSS, JavaScript, and local JSON data to provide an interactive experience without requiring a backend database.

## FEATURES

- Responsive and user-friendly interface
- Browse upcoming events and workshops
- View detailed event information
- Search events by keywords
- Filter and sort available events
- Online event registration form
- Form validation with error messages
- View and manage registered events
- Store registration details using localStorage
- Use sessionStorage for temporary session data
- Contact form with input validation
- FAQ accordion using jQuery
- Light and dark theme support
- Responsive images and SVG graphics
- Mobile, tablet, and desktop compatibility
- Custom error page (404)

## HOW TO RUN

1. Download or extract the project folder.
2. Open the `Gatherly` project folder in Visual Studio Code.
3. Open the terminal in VS Code.
4. Install the required dependencies:

   ```bash
   npm install
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open the local URL displayed in the terminal in your browser.

**Note:** Running the project through the Vite development server is recommended because the website loads event data from a local JSON file using Fetch API.

## PROJECT STRUCTURE

```text
Gatherly/
│
├── index.html
├── events.html
├── event-details.html
├── register.html
├── my-registrations.html
├── about.html
├── contact.html
├── 404.html
│
├── css/                  # Stylesheets
├── js/                   # JavaScript files
│   └── vendor/
│       └── jquery.min.js
│
├── data/
│   └── events.json       # Event data
│
├── assets/               # Images, icons and other assets
│
├── documentation/       # Project documentation
│
├── package.json
├── package-lock.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

## TECHNOLOGIES USED

- **HTML5:** Provides the structure and semantic elements of the website.
- **CSS3:** Used for styling, layouts, Flexbox, Grid, and responsive design.
- **JavaScript (ES6+):** Handles interactive features, DOM manipulation, form validation, and event management.
- **jQuery:** Used for the FAQ accordion component.
- **JSON:** Stores event information in a structured format.
- **LocalStorage:** Stores registration details, theme preferences, and other user settings.
- **SessionStorage:** Stores temporary session-related information.
- **Vite:** Used as the development server and build tool.

## STORAGE

Gatherly uses browser storage to maintain user data and preferences.

- **localStorage:** Stores registrations and selected preferences.
- **sessionStorage:** Stores temporary session data.

All stored information remains in the user's browser.

## DOCUMENTATION

The `documentation/` folder contains:

- `BOX-MODEL.md` – Explains the CSS box model implementation.
- `TECHNICAL-IMPLEMENTATION.md` – Describes the technical implementation of the project.

## NOTE

Gatherly is a front-end educational project developed to demonstrate web development concepts, event management, form handling, browser storage, and responsive website design.

The project does not require a separate backend server or database. Event information is loaded from a local JSON file, and user-related data is stored in browser storage.