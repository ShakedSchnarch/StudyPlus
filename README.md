# StudyPulse

StudyPulse is a comprehensive, local-first web application designed for students to manage exam periods, track performance, and organize study notes across multiple courses. Built with a focus on data ownership and speed, it operates entirely in the browser, offering a seamless and responsive experience.

## Features

- **Multi-Course Management**: Switch between courses effortlessly. Configure topics and difficulty levels per course.
- **Exam Logging**: Document practice exams with detailed question-level breakdown (score, topic, sub-topic, difficulty).
- **Performance Analytics**: visualize progress with exam trend lines, difficulty distribution charts, and topic-based strength/weakness analysis.
- **Study Planner**: Import Excel-based study schedules and view them directly within the application.
- **Notes System**: Centralized repository for question-specific notes, filterable by topic for focused review.
- **Local Data Handling**: All data is stored locally in the browser (localStorage) or synced to a user-selected local backup directory for data sovereignty.
- **Data Portability**: Full JSON export/import and CSV export capabilities.

## Architecture

This project is built using:

- **React 18**: For a dynamic and responsive user interface.
- **Vite**: Ensuring a fast and modern development experience.
- **Recharts**: For powerful and customizable data visualization.
- **Tailwind CSS**: For a clean, modern, and maintainable design system.
- **Local File System API**: allowing direct integration with the user's local file system for backup management.

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/yourusername/studypulse.git
   cd studypulse
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173`.

## Usage

### Adding a Course

Courses are defined in `public/assets/courses.json`. You can modify this file or use the in-app "New Course" feature to add courses dynamically.

### Planner Integration

To use the Study Planner tab, upload an `.xlsx` file containing your schedule. The application parses the first sheet and displays it as a formatted schedule.

### Data Backup

Click "Select Backup Directory" to grant the application access to a local folder. StudyPulse will automatically save a JSON backup of your data to this location whenever changes are made.

## License

This project is open source and available under the [MIT License](LICENSE).
