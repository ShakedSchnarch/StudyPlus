<div align="center">
  <img src="https://raw.githubusercontent.com/ShakedSchnarch/StudyPlus/main/public/assets/logo.png" alt="StudyPulse Logo" width="120" />
  <h1>StudyPulse</h1>
  <p>
    <strong>The ultimate local-first student companion for exam planning, tracking, and insights.</strong>
  </p>
  <p>
    <a href="#features">Features</a> •
    <a href="#installation">Installation</a> •
    <a href="#usage">Usage</a> •
    <a href="#license">License</a>
  </p>

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=flat&logo=react&logoColor=%2361DAFB)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=flat&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=flat&logo=tailwind-css&logoColor=white)

</div>

<br />

<div align="center">
  <img src="https://raw.githubusercontent.com/ShakedSchnarch/StudyPlus/main/public/assets/preview.png" alt="StudyPulse Dashboard Preview" width="100%" style="border-radius: 10px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);" />
</div>

<br />

## ⚡ Overview

**StudyPulse** is a comprehensive, local-first web application designed for students to manage exam periods, track performance, and organize study notes across multiple courses. Built with a focus on **data sovereignty** and **speed**, it operates entirely in the browser, offering a seamless and responsive experience without needing a dedicated backend.

## ✨ Features

- 📚 **Multi-Course Management**: Switch between courses effortlessly. Configure topics and difficulty levels per course.
- 📝 **Exam Logging**: Document practice exams with detailed question-level breakdown (score, topic, sub-topic, difficulty).
- 📊 **Performance Analytics**: Visualize progress with exam trend lines, difficulty distribution charts, and topic-based strength/weakness analysis.
- 📅 **Study Planner**: Import Excel-based study schedules and view them directly within the application.
- 💡 **Notes System**: Centralized repository for question-specific notes, filterable by topic for focused review.
- 🔒 **Local Data Handling**: All data is stored locally in the browser (`localStorage`) or synced to a user-selected local backup directory.
- 📤 **Data Portability**: Full JSON export/import and CSV export capabilities.

## 🛠️ Architecture

This project is built using modern web standards:

- **React 18**: Dynamic and responsive UI.
- **Vite**: Ultra-fast build tool and dev server.
- **Recharts**: Powerful data visualization.
- **Tailwind CSS**: Utility-first styling for a polished look.
- **File System API**: Direct local file access for secure backups.

## 🚀 Installation

1. **Clone the repository**:

   ```bash
   git clone https://github.com/ShakedSchnarch/StudyPlus.git
   cd StudyPlus
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Start the development server**:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173` in your browser.

## 📖 Usage

### Adding a Course

Courses are defined in `public/assets/courses.json`. You can modify this file or use the in-app **"New Course"** feature to add courses dynamically.

### Planner Integration

To use the Study Planner tab, upload an `.xlsx` file containing your schedule. The application parses the first sheet and displays it as a formatted schedule.

### Data Backup

Click **"Select Backup Directory"** to grant access to a local folder. StudyPulse will automatically save a JSON backup of your data to this location whenever changes are made.

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
