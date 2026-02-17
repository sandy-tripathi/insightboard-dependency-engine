# Deployment Guide

## Quick Deploy to Vercel (Recommended)

### Prerequisites
1. GitHub account
2. Vercel account (free tier works)
3. Anthropic API key ([Get one here](https://console.anthropic.com/))
4. PostgreSQL database (Vercel provides free Postgres)

### Step-by-Step Deployment

#### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: InsightBoard Dependency Engine"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

#### 2. Deploy to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Click "Add New" → "Project"
3. Import your GitHub repository
4. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`

#### 3. Set Environment Variables
In Vercel dashboard, go to Settings → Environment Variables and add:

```env
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
POSTGRES_URL=postgresql://user:pass@host:port/db
```

#### 4. Set Up Database
Option A: Use Vercel Postgres (Recommended)
1. In your Vercel project, go to "Storage" tab
2. Click "Create Database" → "Postgres"
3. Connect the database to your project
4. Vercel will auto-populate `POSTGRES_URL`

Option B: Use External PostgreSQL
- Use any PostgreSQL provider (Supabase, Railway, Neon, etc.)
- Add connection string to `POSTGRES_URL`

#### 5. Run Database Migrations
After first deployment, run migrations:

```bash
# Install Vercel CLI
npm i -g vercel

# Link to your project
vercel link

# Run migrations
vercel env pull .env.local
npm run db:push
```

#### 6. Verify Deployment
Your app will be live at: `https://your-project.vercel.app`

Test by:
1. Submitting a sample transcript
2. Waiting for analysis
3. Viewing the dependency graph

---

## Alternative: Deploy to Railway

### 1. Create Railway Account
Go to [railway.app](https://railway.app)

### 2. Create New Project
1. Click "New Project"
2. Select "Deploy from GitHub repo"
3. Connect your repository

### 3. Add PostgreSQL
1. Click "New" → "Database" → "Add PostgreSQL"
2. Railway will provision a database

### 4. Set Environment Variables
```env
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
POSTGRES_URL=${{Postgres.DATABASE_URL}}
```

### 5. Deploy
Railway will automatically build and deploy.

---

## Alternative: Deploy to Render

### 1. Create Render Account
Go to [render.com](https://render.com)

### 2. Create Web Service
1. New → Web Service
2. Connect GitHub repository
3. Configure:
   - **Build Command**: `npm install && npm run build && npm run db:push`
   - **Start Command**: `npm start`

### 3. Add PostgreSQL Database
1. New → PostgreSQL
2. Copy the connection string

### 4. Set Environment Variables
```env
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
POSTGRES_URL=<your-postgres-connection-string>
```

---

## Post-Deployment Checklist

- [ ] App loads successfully
- [ ] Can submit transcript
- [ ] AI analysis completes
- [ ] Dependency graph renders
- [ ] Can complete tasks
- [ ] Task statuses update correctly
- [ ] No console errors

---

## Troubleshooting

### "Failed to connect to database"
- Verify `POSTGRES_URL` is correct
- Check database is accessible from deployment platform
- Run `npm run db:push` to create tables

### "Anthropic API Error"
- Verify `ANTHROPIC_API_KEY` is set correctly
- Check API key is valid at console.anthropic.com
- Ensure you have API credits

### "Build Failed"
- Check all dependencies are in `package.json`
- Ensure Node.js version is 18+
- Review build logs for specific errors

### "Slow Performance"
- Upgrade to production database (not hobby tier)
- Enable database connection pooling
- Consider implementing Redis for job queue

---

## Monitoring

### Vercel
- Analytics: Vercel dashboard → Analytics
- Logs: Project → Deployments → View logs
- Errors: Automatically tracked in dashboard

### Railway
- Logs: Project → Service → Logs tab
- Metrics: Built-in metrics dashboard

### Render
- Logs: Service → Logs
- Metrics: Service → Metrics

---

## Scaling Considerations

### For Production Use:

1. **Database**
   - Use production-tier database with connection pooling
   - Add read replicas for high traffic
   - Set up automated backups

2. **Job Queue**
   - Replace in-memory queue with Redis
   - Use Bull or BullMQ for robust job processing
   - Add retry logic for failed jobs

3. **Caching**
   - Implement Redis caching for frequently accessed jobs
   - Cache LLM responses for identical transcripts
   - Use CDN for static assets

4. **Monitoring**
   - Set up error tracking (Sentry, Rollbar)
   - Add performance monitoring (New Relic, Datadog)
   - Configure uptime monitoring

5. **Security**
   - Add rate limiting
   - Implement authentication
   - Enable CORS restrictions
   - Add input sanitization

---

## Cost Estimates

### Vercel (Recommended for MVP)
- **Free Tier**: Sufficient for demo/testing
- **Pro ($20/mo)**: Good for small production use
- **Includes**: 100GB bandwidth, serverless functions

### Database
- **Vercel Postgres Free**: 60 hours/month compute
- **Vercel Postgres Pro**: $10/month for production
- **Alternatives**: Supabase (free tier available)

### Anthropic API
- **Claude Sonnet 4**: ~$3 per million input tokens
- **Estimated cost**: $0.01-0.05 per transcript analysis
- **Budget**: $10-50/month for moderate usage

**Total MVP Cost: $0-50/month**

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review deployment platform documentation
3. Check Anthropic API status
4. Review application logs

---

**Good luck with your deployment! 🚀**
