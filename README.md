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

The app still opens with the sample candidates and their saved results. Any resume you add, including the "Quick fill" samples, is read with simple text rules, and the app shows "Local Logical Fallback". The same happens if a Gemini request fails.

- Only details found in the text are shown. Missing sections say "Not found in the resume."
- It works best when the resume has clear headings such as Skills, Education and Experience.
- PDF and Word files need Gemini. Without it, paste the text or upload a `.txt` file.
- Scores come from comparing the two skill lists. The suggested roles and courses are generic examples, not real course listings.

## Limitations

- **Scores are AI estimates.** Gemini writes the scores and their explanations, so they can vary between runs. They have not been checked against real hiring decisions and should not be used to make them.
- **AI can misread a resume.** Gemini is told to use only what the resume says, but the profile should still be checked.
- **The similarity score has a default.** If the embedding request fails while the rest of the match succeeds, the server uses 75% as a placeholder.
- **Nothing is saved.** Candidates, jobs and results are kept in memory and are lost when the server restarts.
- **There is no login**, so the app is not ready to be put online with real people's data.
- **Resumes are sent to Google** when an API key is set. Use sample resumes for testing.

## Project files

| File | Purpose |
| --- | --- |
| `server.ts` | Express server, Gemini calls, similarity calculation and sample data |
| `src/App.tsx` | The interface, and matching without Gemini |
| `src/basicReader.ts` | Reads resume text without Gemini |
| `src/types.ts` | Shared data types |
| `.env.example` | Example environment settings |
