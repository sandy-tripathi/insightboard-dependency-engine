# Quick Start Guide

Get InsightBoard Dependency Engine running in 5 minutes! ⚡

## Prerequisites

- ✅ Node.js 18 or higher ([Download](https://nodejs.org/))
- ✅ Git
- ✅ A terminal/command prompt

## Step 1: Get the Code

```bash
# Clone the repository
git clone <your-repo-url>
cd insightboard-dependency-engine

# Or download and extract the ZIP
```

## Step 2: Install Dependencies

```bash
npm install
```

This will install all required packages (~2-3 minutes).

## Step 3: Set Up Environment

```bash
# Copy the example environment file
cp .env.example .env.local

# Edit .env.local and add your credentials
```

You need:

### 🔑 Anthropic API Key
1. Go to [console.anthropic.com](https://console.anthropic.com/)
2. Sign up or log in
3. Create an API key
4. Copy the key (starts with `sk-ant-`)
5. Paste into `.env.local`: `ANTHROPIC_API_KEY=sk-ant-xxx...`

### 🗄️ PostgreSQL Database

**Option A: Vercel Postgres (Easiest, Free)**
1. Sign up at [vercel.com](https://vercel.com)
2. Create a new project
3. Go to Storage → Create Database → Postgres
4. Copy the connection string
5. Paste into `.env.local`: `POSTGRES_URL=postgresql://...`

**Option B: Supabase (Free)**
1. Sign up at [supabase.com](https://supabase.com)
2. Create a new project
3. Go to Settings → Database → Connection String
4. Copy the connection pooling string
5. Paste into `.env.local`

**Option C: Local PostgreSQL**
```bash
# Install PostgreSQL locally
# macOS: brew install postgresql
# Ubuntu: apt-get install postgresql

# Create database
createdb insightboard

# Use connection string:
POSTGRES_URL=postgresql://localhost:5432/insightboard
```

## Step 4: Set Up Database

```bash
npm run db:push
```

This creates the necessary tables in your database.

## Step 5: Start the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser!

## Step 6: Try It Out

1. Click **"LOAD_SAMPLE"** to load example transcript
2. Click **"ANALYZE_TRANSCRIPT"**
3. Wait 10-15 seconds for AI processing
4. View your dependency graph! 🎉

## Next Steps

- ✨ Try with your own meeting transcripts
- 🎨 Switch between Graph and List views
- ✅ Click "COMPLETE" on tasks to unlock dependencies
- 📖 Read [README.md](README.md) for full documentation
- 🚀 Deploy to production (see [DEPLOYMENT.md](DEPLOYMENT.md))

## Troubleshooting

### "Module not found" error
```bash
rm -rf node_modules package-lock.json
npm install
```

### Database connection failed
- Check your `POSTGRES_URL` is correct
- Verify the database exists and is accessible
- Make sure firewall allows connections

### Anthropic API error
- Verify your API key is valid
- Check you have API credits at console.anthropic.com
- Ensure no typos in `.env.local`

### Port 3000 already in use
```bash
# Kill the process using port 3000
npx kill-port 3000

# Or use a different port
PORT=3001 npm run dev
```

## Common Issues

**Q: The analysis takes forever**
A: First analysis can take 10-15 seconds. This is normal for LLM processing.

**Q: Can I use a different LLM?**
A: Yes! Edit `lib/llm.ts` to use OpenAI, Gemini, or any other provider.

**Q: How do I deploy this?**
A: See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment guides for Vercel, Railway, and Render.

**Q: Where can I get help?**
A: Check the full [README.md](README.md) or open an issue on GitHub.

## Demo Video

[Link to demo video - record a 2-minute walkthrough]

## Screenshots

### Input Screen
![Input Screen](screenshots/input.png)

### Graph View
![Graph View](screenshots/graph.png)

### List View
![List View](screenshots/list.png)

---

**Need help?** Check out:
- 📖 [Full Documentation](README.md)
- 🔧 [Technical Details](TECHNICAL.md)
- 🚀 [Deployment Guide](DEPLOYMENT.md)
- 🧪 [Testing Guide](TESTING.md)

**Happy coding! 🎉**
