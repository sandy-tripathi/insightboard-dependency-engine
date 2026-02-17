#!/bin/bash

# InsightBoard Dependency Engine - Setup Script
# This script helps set up the project locally

set -e

echo "🚀 InsightBoard Dependency Engine - Setup"
echo "========================================"
echo ""

# Check Node.js version
echo "📦 Checking Node.js version..."
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Error: Node.js 18 or higher is required"
    echo "   Current version: $(node -v)"
    echo "   Please upgrade Node.js: https://nodejs.org/"
    exit 1
fi
echo "✅ Node.js $(node -v) detected"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo "✅ Dependencies installed"
echo ""

# Check for .env file
if [ ! -f ".env.local" ]; then
    echo "⚙️  Creating .env.local file..."
    cp .env.example .env.local
    echo "✅ .env.local created from .env.example"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env.local and add your credentials:"
    echo "   - ANTHROPIC_API_KEY: Get from https://console.anthropic.com/"
    echo "   - POSTGRES_URL: Your PostgreSQL connection string"
    echo ""
    read -p "Press Enter after you've updated .env.local..."
else
    echo "✅ .env.local already exists"
fi
echo ""

# Check if API key is set
if grep -q "sk-ant-xxxxx" .env.local || grep -q "ANTHROPIC_API_KEY=$" .env.local; then
    echo "⚠️  Warning: ANTHROPIC_API_KEY not set in .env.local"
    echo "   Get your API key from: https://console.anthropic.com/"
    echo ""
fi

# Check if database URL is set
if grep -q "POSTGRES_URL=$" .env.local || grep -q "postgresql://user:password@localhost" .env.local; then
    echo "⚠️  Warning: POSTGRES_URL not set in .env.local"
    echo "   You need a PostgreSQL database to run this application"
    echo ""
    echo "   Quick options:"
    echo "   1. Use Vercel Postgres (free): https://vercel.com/docs/storage/vercel-postgres"
    echo "   2. Use Supabase (free): https://supabase.com/"
    echo "   3. Use local PostgreSQL"
    echo ""
fi

# Ask about database setup
echo "🗄️  Database Setup"
echo "-----------------"
read -p "Have you set up your database? (y/n): " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Running database migrations..."
    npm run db:push
    echo "✅ Database migrations complete"
else
    echo "⚠️  Skipping database migrations"
    echo "   Run 'npm run db:push' after setting up your database"
fi
echo ""

# Setup complete
echo "✅ Setup complete!"
echo ""
echo "🎯 Next steps:"
echo "   1. Make sure your .env.local has valid credentials"
echo "   2. Run 'npm run dev' to start the development server"
echo "   3. Open http://localhost:3000 in your browser"
echo ""
echo "📚 Documentation:"
echo "   - README.md: Full project documentation"
echo "   - DEPLOYMENT.md: Deployment guide"
echo ""
echo "Happy coding! 🚀"
