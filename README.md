# ProjectFlow — Issue Tracker

A full-stack project management app (like a simplified JIRA) built with **React**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

---

## What This App Does

- **Sign up / Sign in** with email and password
- **Create projects** with a name and short key (e.g. "FRONT")
- **Create issues** (bugs, tasks, features) inside projects
- **Track status** (open → in progress → review → done → closed)
- **Set priority** (low, medium, high, critical)
- **Assign issues** to yourself
- **Comment** on issues
- **AI Assistant** chat panel (optional, needs extra setup)

---

## Setup Guide (Step by Step)

### Step 1: Install Node.js

You need Node.js to run this project. Download it from:  
👉 https://nodejs.org (pick the LTS version)

To check if it's installed, open your terminal and type:
```
node --version
```

### Step 2: Create a Supabase Project (free database)

1. Go to https://supabase.com and create a free account
2. Click **"New Project"**
3. Give it a name like `projectflow`, set a password, pick a region
4. Wait for it to finish setting up (about 1 minute)

### Step 3: Set Up the Database Tables

1. In your Supabase project, click **"SQL Editor"** in the left sidebar
2. Click **"New Query"**
3. Open the file `supabase-schema.sql` from this project folder
4. Copy ALL the text and paste it into the SQL Editor
5. Click **"Run"** — this creates the tables your app needs

### Step 4: Get Your Supabase Keys

1. In Supabase, go to **Settings** → **API**
2. You'll see:
   - **Project URL** — looks like `https://abc123.supabase.co`
   - **anon public key** — a long string starting with `eyJ...`

### Step 5: Set Up the Project Files

Open your terminal, navigate to this project folder, then:

```bash
# Install all the packages the app needs
npm install

# Create your environment file
cp .env.example .env
```

Now open the `.env` file in a text editor and fill in your Supabase values:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### Step 6: Run the App

```bash
npm run dev
```

Open your browser and go to: **http://localhost:5173**

You should see the login page! Create an account and start using the app.

---

## Project Structure

Here's what each folder and file does:

```
projectflow/
├── index.html              ← The HTML page that loads the app
├── package.json            ← Lists all packages/dependencies
├── vite.config.ts          ← Build tool config
├── tailwind.config.js      ← Tailwind CSS config
├── supabase-schema.sql     ← Database table definitions
├── .env.example            ← Template for your secret keys
│
└── src/
    ├── main.tsx            ← Entry point — loads React
    ├── App.tsx             ← Sets up all the page routes
    ├── index.css           ← Global styles, animations, glass effects
    │
    ├── lib/                ← Backend/utility code
    │   ├── supabase.ts     ← Connects to your Supabase database
    │   ├── auth.tsx        ← Login/signup logic + user state
    │   ├── insforge.ts     ← Email verification helper
    │   └── api.ts          ← All database operations (CRUD)
    │
    ├── components/         ← Reusable UI pieces
    │   ├── Layout.tsx      ← Sidebar + top bar (the app shell)
    │   ├── AIChatPanel.tsx ← The AI chat sliding panel
    │   └── StatusBadge.tsx ← Colored badges for status/priority/type
    │
    └── pages/              ← Full pages
        ├── ProtectedRoute.tsx ← Login/signup screen
        ├── Dashboard.tsx      ← Home page with stats
        ├── Projects.tsx       ← List of all projects
        ├── ProjectDetail.tsx  ← Single project + its issues
        ├── NewProject.tsx     ← Create project form
        ├── NewIssue.tsx       ← Create issue form
        ├── IssueDetail.tsx    ← Single issue + comments
        └── MyIssues.tsx       ← Issues assigned to you
```

---

## Tech Stack

| What           | Technology     | Why                                |
|----------------|----------------|------------------------------------|
| Frontend       | React 19       | Build interactive UIs              |
| Language       | TypeScript     | Catch bugs before they happen      |
| Styling        | Tailwind CSS   | Fast, consistent styling           |
| Routing        | React Router 7 | Navigate between pages             |
| Database       | Supabase       | Free PostgreSQL + auth + API       |
| Icons          | Lucide React   | Beautiful, clean icons             |
| Build Tool     | Vite           | Super fast dev server              |

---

## AI Assistant

The AI chat panel works out of the box — **no API key or backend setup required**. It uses [Pollinations.ai](https://pollinations.ai), a free OpenAI-compatible service, called directly from the browser with streaming responses.

If you'd rather swap in your own provider (OpenAI, Anthropic, Gemini, Groq, etc.), edit `sendAIMessage` in `src/lib/api.ts`.

---

## Common Issues

**"Missing Supabase environment variables"**  
→ Make sure you created a `.env` file (not `.env.example`) with your real Supabase URL and key.

**"Failed to fetch" errors**  
→ Check that your Supabase project is running and the URL in `.env` is correct.

**Can't sign up / sign in**  
→ In Supabase, go to Authentication → Settings and make sure "Enable Email Signup" is turned on. You may also want to disable "Confirm email" for easier testing.

**Styles look broken**  
→ Make sure `npm install` completed successfully. Try deleting `node_modules` and running `npm install` again.
