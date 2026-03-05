# Homework Manager

A cross-platform homework management application that works on both desktop and mobile devices. Built as a Progressive Web App (PWA) using vanilla JavaScript, HTML, and CSS with IndexedDB for data storage.

## Features

- ✅ Add, edit, and delete homework assignments
- ✅ Track due dates with visual indicators
- ✅ Categorize by subject
- ✅ Set priority levels (high, medium, low)
- ✅ Mark assignments as completed
- ✅ Filter assignments by subject, status, or due date
- ✅ Dashboard with statistics
- ✅ Responsive design for desktop and mobile
- ✅ Works offline (PWA functionality)
- ✅ Data persists in browser's IndexedDB

## How to Use

### Installation

1. Clone or download this repository to your computer
2. Open `index.html` in your web browser
3. The app will work immediately - no installation required!

### As a Progressive Web App (PWA)

1. Open the app in Chrome, Edge, or Firefox
2. Click the install button that appears in the address bar
3. Install it like a regular app on your device

### Adding Assignments

1. Click the "Add Assignment" button
2. Fill in the assignment details:
   - Title (required)
   - Subject (required)
   - Due date and time (required)
   - Priority level
   - Description (optional)
3. Click "Save Assignment"

### Managing Assignments

- Click "Mark Complete" to mark an assignment as finished
- Use "Edit" to modify assignment details
- Use "Delete" to remove an assignment
- Use the filters to sort assignments by subject, status, or due date

## Technical Details

- **Database**: IndexedDB via Dexie.js library
- **Storage**: Local browser storage (no server required)
- **Framework**: Vanilla JavaScript (no external frameworks)
- **Responsive**: Works on mobile, tablet, and desktop
- **Offline Capable**: PWA with service worker caching

## Project Structure

```
homework-manager/
├── index.html          # Main HTML file
├── styles.css          # Styling
├── app.js              # Main application logic
├── sw.js               # Service worker for PWA
├── manifest.json       # PWA manifest file
├── package.json        # Dependencies
└── README.md           # This file
```

## Data Model

The app stores assignments with the following properties:
- `id`: Unique identifier
- `title`: Assignment title
- `subject`: Subject category
- `dueDate`: Due date and time
- `priority`: Priority level (high, medium, low)
- `status`: Status (pending, completed, overdue)
- `description`: Additional details
- `createdAt`: Creation timestamp
- `completedAt`: Completion timestamp

## Security & Privacy

- All data is stored locally in your browser
- No personal data is sent to any server
- You have full control over your data
- Data remains on your device unless you choose to back it up manually

## Contributing

Feel free to fork this repository and submit pull requests for improvements. This is an open-source project designed to help students manage their homework efficiently.