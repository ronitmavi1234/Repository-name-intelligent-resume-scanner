# 🤖 ResumeAI — AI-Powered Resume Analyzer & Job Recommender

A full-stack web application that analyzes resumes using AI to provide ATS scoring, skill extraction, improvement suggestions, and personalized job recommendations.

![Tech Stack](https://img.shields.io/badge/React-18-blue?logo=react)
![Tech Stack](https://img.shields.io/badge/Node.js-Express-green?logo=node.js)
![Tech Stack](https://img.shields.io/badge/Tailwind_CSS-3-purple?logo=tailwindcss)
![Tech Stack](https://img.shields.io/badge/OpenAI-GPT-black?logo=openai)

---

## ✨ Features

- **📄 Smart Resume Upload** — Drag-and-drop PDF upload with instant parsing
- **🧠 AI Analysis** — Powered by OpenAI GPT for intelligent resume evaluation
- **📊 ATS Scoring** — Get your resume's ATS compatibility score (0-100)
- **🔍 Skill Extraction** — Automatically identifies your technical and soft skills
- **⚠️ Gap Analysis** — Highlights missing industry skills you should add
- **💡 Suggestions** — Personalized improvement recommendations
- **💼 Job Matching** — Real job recommendations from Adzuna based on your skills
- **🌙 Dark Theme** — Premium dark UI with glassmorphism effects

---

## 🏗️ Architecture

```
resume-analyzer/
├── client/                 # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Home & Dashboard pages
│   │   ├── services/       # API client
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── tailwind.config.js
│   └── package.json
│
├── server/                 # Node.js + Express backend
│   ├── controllers/        # Request handlers
│   ├── routes/             # API route definitions
│   ├── utils/              # PDF parser, OpenAI, Adzuna services
│   ├── uploads/            # Temporary PDF storage
│   ├── server.js
│   ├── .env
│   └── package.json
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- API Keys:
  - [OpenAI API Key](https://platform.openai.com/api-keys)
  - [Adzuna API Credentials](https://developer.adzuna.com/)

### 1. Clone & Navigate

```bash
cd resume-analyzer
```

### 2. Setup Backend

```bash
cd server
npm install
```

Edit the `.env` file with your API keys:

```env
PORT=5000
OPENAI_API_KEY=sk-your-openai-api-key-here
ADZUNA_APP_ID=your-adzuna-app-id
ADZUNA_APP_KEY=your-adzuna-app-key
```

Start the backend server:

```bash
npm run dev
```

The server will start on `http://localhost:5000`.

### 3. Setup Frontend

Open a **new terminal**:

```bash
cd client
npm install
npm run dev
```

The frontend will start on `http://localhost:5173`.

### 4. Use the App

1. Open `http://localhost:5173` in your browser
2. Upload a PDF resume (drag-and-drop or click to browse)
3. Wait for the AI to analyze your resume
4. View your dashboard with ATS score, skills, suggestions, and job matches!

---

## 🔌 API Endpoints

| Method | Endpoint             | Description                    |
|--------|----------------------|--------------------------------|
| POST   | `/api/upload-resume` | Upload PDF & get full analysis |
| GET    | `/api/jobs?skills=`  | Search jobs by skills          |

### POST /api/upload-resume

**Request:** `multipart/form-data` with field `resume` (PDF file)

**Response:**
```json
{
  "success": true,
  "analysis": {
    "name": "John Doe",
    "skills": ["JavaScript", "React", "Node.js"],
    "education": ["B.S. Computer Science"],
    "experience": "5 years in software development...",
    "atsScore": 78,
    "resumeSummary": "Experienced full-stack developer...",
    "missingSkills": ["TypeScript", "Docker", "AWS"],
    "suggestions": ["Add more quantifiable achievements..."],
    "recommendedRoles": ["Senior Frontend Developer", "Full Stack Engineer"]
  },
  "jobs": [
    {
      "title": "Senior React Developer",
      "company": "TechCorp",
      "salary": "$120,000 - $150,000",
      "location": "San Francisco, CA",
      "url": "https://..."
    }
  ]
}
```

---

## 🔑 Environment Variables

| Variable          | Description              | Required |
|-------------------|--------------------------|----------|
| `PORT`            | Server port (default 5000)| No       |
| `OPENAI_API_KEY`  | OpenAI API key           | Yes      |
| `ADZUNA_APP_ID`   | Adzuna application ID    | Yes      |
| `ADZUNA_APP_KEY`  | Adzuna application key   | Yes      |

> **Note:** The app includes fallback/mock data when API keys are not configured, so you can test the UI without real API keys.

---

## 🛠️ Tech Stack Details

| Technology   | Purpose                        |
|-------------|--------------------------------|
| React 18    | Frontend UI framework          |
| Vite        | Frontend build tool            |
| Tailwind v3 | Utility-first CSS framework    |
| Express.js  | Backend API framework          |
| Multer      | File upload middleware         |
| pdf-parse   | PDF text extraction            |
| OpenAI SDK  | AI resume analysis             |
| Adzuna API  | Real-time job search           |
| Axios       | HTTP client                    |

---

## 📝 How It Works

```
User uploads PDF → Multer saves file → pdf-parse extracts text
   → OpenAI analyzes resume → Adzuna finds matching jobs
      → Combined results displayed on Dashboard
```

1. **Upload**: User drags or selects a PDF resume
2. **Parse**: Backend extracts raw text using `pdf-parse`
3. **Analyze**: Text is sent to OpenAI with a structured prompt requesting JSON output
4. **Match Jobs**: Top 3 extracted skills are used to query the Adzuna job search API
5. **Display**: Frontend renders a beautiful dashboard with all insights

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
