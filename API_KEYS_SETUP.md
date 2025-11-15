# 🔑 API Keys Setup Guide

## Overview
This Onebox Email Aggregator requires the following API keys to function:

1. **Google Gemini AI** (for email categorization and AI-powered replies)
2. **Slack Webhook** (optional - for notifications)
3. **External Webhook** (optional - for custom integrations)

---

## 1. Google Gemini AI API Key

### Step 1: Go to Google AI Studio
1. Open your browser and visit: **https://makersuite.google.com/app/apikey**
2. Sign in with your Google account

### Step 2: Create API Key
1. Click the **"Create API Key"** button
2. Select an existing Google Cloud project or create a new one
3. Click **"Create API key in existing project"** or **"Create API key in new project"**

### Step 3: Copy Your API Key
1. Your API key will be displayed (starts with `AIza...`)
2. Click the copy button to copy it to clipboard
3. **Important:** Keep this key secure and don't share it publicly

### Step 4: Add to Your Project
1. Open `packages/backend/.env` file
2. Find the line: `GEMINI_API_KEY=`
3. Paste your API key after the equals sign:
   ```
   GEMINI_API_KEY=AIzaSyDxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

### Pricing & Limits
- **Gemini 1.5 Flash**: FREE tier includes 15 requests per minute
- **Gemini 1.5 Pro**: Higher limits, paid tiers available
- Check current pricing: https://ai.google.dev/pricing

---

## 2. Slack Webhook URL (Optional)

### Step 1: Open Slack Workspace
1. Go to https://api.slack.com/apps
2. Click **"Create New App"** → **"From scratch"**
3. Give it a name like "Onebox Email Notifier"
4. Select your workspace

### Step 2: Enable Incoming Webhooks
1. In the left sidebar, click **"Incoming Webhooks"**
2. Toggle **"Activate Incoming Webhooks"** to **ON**
3. Scroll down and click **"Add New Webhook to Workspace"**
4. Select the channel where you want notifications (e.g., #inbox)
5. Click **"Allow"**

### Step 3: Copy Webhook URL
1. You'll see a webhook URL like:
   ```
   https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX
   ```
2. Click **"Copy"** to copy the URL

### Step 4: Add to Your Project
1. Open `packages/backend/.env` file
2. Find the line: `SLACK_WEBHOOK_URL=`
3. Paste your webhook URL:
   ```
   SLACK_WEBHOOK_URL=https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX
   ```

### When Notifications Are Sent
- Automatically sent when an email is categorized as **"Interested"**
- Includes email subject, sender, and preview

---

## 3. External Webhook URL (Optional)

### For Testing - Webhook.site
1. Visit: **https://webhook.site**
2. You'll automatically get a unique URL like:
   ```
   https://webhook.site/12345678-1234-1234-1234-123456789012
   ```
3. Copy this URL
4. Add to your `.env` file:
   ```
   EXTERNAL_WEBHOOK_URL=https://webhook.site/12345678-1234-1234-1234-123456789012
   ```
5. All "Interested" emails will POST JSON data to this URL
6. View incoming webhooks in real-time on webhook.site

### For Production - Your Own Endpoint
1. Create an endpoint in your app that accepts POST requests
2. The payload will be JSON format:
   ```json
   {
     "emailId": "uuid",
     "subject": "Email subject",
     "from": "sender@example.com",
     "label": "Interested",
     "timestamp": "2025-11-15T14:30:00.000Z"
   }
   ```
3. Add your endpoint URL to `.env`:
   ```
   EXTERNAL_WEBHOOK_URL=https://your-domain.com/api/webhooks/email
   ```

---

## 4. Gmail/Outlook IMAP Credentials

### Gmail - App-Specific Password

#### Step 1: Enable 2-Factor Authentication
1. Go to https://myaccount.google.com/security
2. Enable **2-Step Verification** if not already enabled

#### Step 2: Generate App Password
1. Go to https://myaccount.google.com/apppasswords
2. Select App: **Mail**
3. Select Device: **Other (Custom name)**
4. Enter name: **Onebox Email Aggregator**
5. Click **Generate**
6. Copy the 16-character password (e.g., `abcd efgh ijkl mnop`)

#### Step 3: Use in Application
When adding a Gmail account via the UI:
- **Host**: `imap.gmail.com`
- **Port**: `993`
- **Secure**: `Yes`
- **Email**: `your-email@gmail.com`
- **Password**: Use the app-specific password (remove spaces)

### Outlook/Office365

#### IMAP Settings:
- **Host**: `outlook.office365.com`
- **Port**: `993`
- **Secure**: `Yes`
- **Email**: `your-email@outlook.com`
- **Password**: Your regular Outlook password

**Note:** If you have 2FA enabled, you may need an app-specific password:
1. Go to https://account.live.com/proofs/AppPassword
2. Create app password for "Mail"
3. Use that password instead

---

## 5. Complete .env File Example

```env
# Database
DATABASE_URL=postgresql://onebox:onebox_dev_pass@localhost:5432/onebox

# Redis
REDIS_URL=redis://localhost:6379

# Elasticsearch
ELASTICSEARCH_URL=http://localhost:9200

# Chroma Vector DB
CHROMA_URL=http://localhost:8000

# Google Gemini AI
GEMINI_API_KEY=AIzaSyDxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GEMINI_MODEL=gemini-1.5-flash

# Slack Webhook (optional)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX

# External Webhook (optional)
EXTERNAL_WEBHOOK_URL=https://webhook.site/12345678-1234-1234-1234-123456789012

# Server Configuration
PORT=3001
NODE_ENV=development

# Email Encryption Secret (must be 32+ characters)
ENCRYPTION_SECRET=your-super-secret-32-character-or-longer-encryption-key

# Frontend URL
FRONTEND_URL=http://localhost:3000
```

---

## 6. Testing Without API Keys

The application will work **without** API keys in "mock mode":

### Without Gemini API Key:
- ✅ Email categorization will use keyword-based fallback
- ✅ Basic label assignment still works (Interested, Spam, etc.)
- ❌ AI-powered reply suggestions won't work (shows mock reply)

### Without Slack Webhook:
- ✅ Application works normally
- ❌ No Slack notifications sent

### Without External Webhook:
- ✅ Application works normally
- ❌ No webhook POST requests sent

---

## 7. Verification

### Check if Gemini API is Working:
1. Add an email account in the UI
2. Check backend logs for: `✅ Gemini AI client initialized for email categorization`
3. If you see `⚠️ No Gemini API key found, using mock categorizer`, add your key

### Check if Slack Webhook is Working:
1. Manually change an email label to "Interested"
2. Check your Slack channel for notification
3. Check backend logs for `📢 Slack notification sent`

### Check if External Webhook is Working:
1. Go to your webhook.site URL
2. Change an email label to "Interested"
3. Refresh webhook.site to see the POST request

---

## 8. Common Issues

### Issue: "Invalid API Key" Error
**Solution:**
- Verify you copied the full key (starts with `AIza`)
- Make sure there are no spaces or quotes in the .env file
- Restart the backend server after adding the key

### Issue: "Failed to send Slack notification"
**Solution:**
- Verify webhook URL is correct and complete
- Test webhook URL with curl:
  ```bash
  curl -X POST -H 'Content-type: application/json' --data '{"text":"Test"}' YOUR_WEBHOOK_URL
  ```
- Check Slack app is installed in your workspace

### Issue: Gmail IMAP Connection Failed
**Solution:**
- Ensure "Less secure app access" is OFF (use app password instead)
- Enable IMAP in Gmail settings: Settings → Forwarding and POP/IMAP → Enable IMAP
- Use app-specific password, not your regular Gmail password

---

## 9. Security Best Practices

1. **Never commit .env file to Git**
   - Already in `.gitignore`
   - Use `.env.example` for documentation

2. **Rotate API keys regularly**
   - Gemini: Regenerate every 90 days
   - Slack: Regenerate if exposed

3. **Use different keys for dev/production**
   - Create separate Google Cloud projects
   - Use different Slack workspaces or channels

4. **Encrypt sensitive data**
   - IMAP passwords are encrypted before storage
   - Change `ENCRYPTION_SECRET` in production

5. **Limit API key permissions**
   - Restrict Gemini API key to specific IP addresses if possible
   - Use Slack bot tokens instead of webhooks for production

---

## 10. Quick Start Checklist

- [ ] Get Gemini API key from https://makersuite.google.com/app/apikey
- [ ] Add `GEMINI_API_KEY` to `packages/backend/.env`
- [ ] (Optional) Create Slack webhook and add `SLACK_WEBHOOK_URL`
- [ ] (Optional) Get webhook.site URL and add `EXTERNAL_WEBHOOK_URL`
- [ ] Generate Gmail app password for your email account
- [ ] Start Docker services: `docker-compose up -d`
- [ ] Start backend: `cd packages/backend && npm run dev`
- [ ] Start frontend: `npm run dev:frontend`
- [ ] Open http://localhost:3000
- [ ] Add your Gmail account via the UI

---

## Need Help?

- **Gemini API Docs**: https://ai.google.dev/docs
- **Slack Webhook Docs**: https://api.slack.com/messaging/webhooks
- **Gmail IMAP Setup**: https://support.google.com/mail/answer/7126229
- **Project Issues**: Check `PROJECT_STATUS.md` and backend logs

**Congratulations! Your Onebox Email Aggregator is ready to use! 🎉**
