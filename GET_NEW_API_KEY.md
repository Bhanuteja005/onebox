# ⚠️ Gemini API Key Leaked - Action Required

## Problem
Your Gemini API key was exposed in public code and has been blocked by Google with this error:
```
[403 Forbidden] Your API key was reported as leaked. Please use another API key.
```

## Solution - Get New API Key

### Step 1: Visit Google AI Studio
Open: **https://aistudio.google.com/app/apikey**

### Step 2: Sign in
Use your Google account (pashikantibhanuteja@gmail.com or any Google account)

### Step 3: Create New API Key
1. Click "Create API Key"
2. Select existing project OR create new one
3. Copy the new key (starts with `AIza...`)

### Step 4: Update .env File
Open `packages/backend/.env` and replace:
```env
GEMINI_API_KEY=YOUR_NEW_GEMINI_API_KEY_HERE
```

With your new key:
```env
GEMINI_API_KEY=AIzaSy...your_actual_key...
```

### Step 5: Restart Backend
```powershell
# Stop the servers (Ctrl+C)
# Then restart
npm run dev
```

## ✅ What's Fixed Now

1. **Frontend auto-refresh**: After adding Gmail account, emails will automatically appear (polls every 5 seconds for 2 minutes)
2. **Better error messages**: Console will show full errors for debugging
3. **Fallback categorization**: Even without API key, emails will be categorized using keyword-based mock system

## 🧪 Test Without API Key

The app will still work with mock categorization:
- "meeting" keywords → Meeting Booked
- "interested", "demo", "call" → Interested  
- "unsubscribe", "spam" → Spam
- "out of office" → Out of Office
- Everything else → Not Interested

## 📝 Security Tips

**NEVER commit API keys to GitHub again!**

Add to `.gitignore`:
```
.env
.env.local
*.env
```

Use environment variables in production:
- Heroku: `heroku config:set GEMINI_API_KEY=...`
- Vercel: Settings → Environment Variables
- Docker: Use secrets or env files not in git
