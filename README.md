# AI Resume System

A web app that reads a resume, compares it with a job description, and explains how well they match. It has one view for candidates and one for recruiters. In the app it is called **ResuMatch AI**.

Built with React, TypeScript, Express and the Google Gemini API, starting from a Google AI Studio app.

## What it does

**For candidates**

- Upload a resume (PDF, DOCX or TXT) or paste its text, and get a structured profile: skills, education, experience, projects and certifications
- Edit the profile
- Compare it with a job and see an overall score, plus scores for skills, experience, keywords and formatting
- See which required skills match and which are missing
- Get feedback, suggested roles and suggested courses
- Print the report

**For recruiters**

- Browse all candidates and their latest scores
- Rank candidates for a selected job
- Add new job descriptions

The app starts with four sample jobs and four made-up candidates, so there is something to look at straight away.

## How matching works

1. Gemini (`gemini-3.5-flash`) turns the resume into structured data.
2. The resume and the job description are each converted to an embedding (`gemini-embedding-2-preview`).
3. The server calculates the cosine similarity of the two embeddings and rescales it to 0–100%.
4. Gemini receives the profile, the job and the similarity, and returns the scores, the reasons behind them, the skill gaps and the recommendations.

## Run it locally

You need [Node.js](https://nodejs.org) and a [Gemini API key](https://aistudio.google.com/apikey).

1. Install the packages:

   ```
   npm install
   ```

2. Create a file named `.env` in the project folder with your key:

   ```
   GEMINI_API_KEY="your-key-here"
   ```

   The name must be `.env`. The server does not read `.env.local`.

3. Start the app and open http://localhost:3000:

   ```
   npm run dev
   ```

On Windows, if PowerShell blocks `npm`, use `npm.cmd` instead.

### Without an API key

The app still opens with the sample candidates and their saved results. Any resume you add, including the "Quick fill" samples, goes through a simple keyword-based fallback, and the app shows "Local Logical Fallback".

**The fallback is only for trying out the interface.** It looks for a name, email, phone number and a fixed list of skills, then fills in education, work experience, projects and awards with placeholder text that does not come from the resume. The same fallback runs if a Gemini request fails.

## Limitations

- **Scores are AI estimates.** Gemini writes the scores and their explanations, so they can vary between runs. They have not been checked against real hiring decisions and should not be used to make them.
- **Some on-screen labels are inaccurate.** The interface mentions BERT, MPNet, SHAP and PostgreSQL. The app uses none of them: embeddings and explanations come from Gemini, and there is no database.
- **Nothing is saved.** Candidates, jobs and results are kept in memory and are lost when the server restarts.
- **There is no login**, so the app is not ready to be put online with real people's data.
- **Resumes are sent to Google** when an API key is set. Use sample resumes for testing.

## Project files

| File | Purpose |
| --- | --- |
| `server.ts` | Express server, Gemini calls, similarity calculation and sample data |
| `src/App.tsx` | The full interface and the no-key fallback |
| `src/types.ts` | Shared data types |
| `.env.example` | Example environment settings |
