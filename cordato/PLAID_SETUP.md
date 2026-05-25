# Plaid Setup Guide — Cordato & Company

## Step 1: Get Plaid Credentials
1. Sign up at https://dashboard.plaid.com
2. Create an app → get `PLAID_CLIENT_ID` and `PLAID_SECRET` (Sandbox first)
3. In Plaid dashboard → Team Settings → API → enable `transactions`, `auth`, `identity`

## Step 2: Deploy Supabase Edge Functions
```bash
# Install Supabase CLI if needed
npm install -g supabase

# Login and link your project
supabase login
supabase link --project-ref fbrqvybcvvpibxxwtzcc

# Set secrets
supabase secrets set PLAID_CLIENT_ID=your_client_id
supabase secrets set PLAID_SECRET=your_sandbox_secret
supabase secrets set PLAID_ENV=sandbox

# Deploy edge functions
supabase functions deploy plaid-link-token
supabase functions deploy plaid-exchange
```

## Step 3: Create Supabase Tables
Run these in your Supabase SQL editor:

```sql
-- Plaid items (one per connected institution)
CREATE TABLE plaid_items (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          TEXT NOT NULL,
  access_token     TEXT NOT NULL,
  item_id          TEXT NOT NULL UNIQUE,
  institution_id   TEXT,
  institution_name TEXT,
  logo_url         TEXT,
  created_at       TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE plaid_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users own their items" ON plaid_items FOR ALL USING (auth.uid()::text = user_id);

-- Plaid accounts (one per bank account)
CREATE TABLE plaid_accounts (
  id                 UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id            TEXT NOT NULL,
  plaid_item_id      UUID REFERENCES plaid_items(id) ON DELETE CASCADE,
  account_id         TEXT NOT NULL UNIQUE,
  name               TEXT,
  type               TEXT,    -- depository, credit, loan, investment
  subtype            TEXT,    -- checking, savings, credit card, mortgage, etc.
  balance_current    NUMERIC,
  balance_available  NUMERIC,
  mask               TEXT,    -- last 4 digits
  institution_name   TEXT,
  institution_id     TEXT,
  created_at         TIMESTAMPTZ DEFAULT now(),
  updated_at         TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE plaid_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users own their accounts" ON plaid_accounts FOR ALL USING (auth.uid()::text = user_id);

-- Plaid transactions (auto-synced)
CREATE TABLE plaid_transactions (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          TEXT NOT NULL,
  plaid_account_id UUID REFERENCES plaid_accounts(id) ON DELETE CASCADE,
  transaction_id   TEXT NOT NULL UNIQUE,
  name             TEXT,
  merchant_name    TEXT,
  amount           NUMERIC,
  date             DATE,
  category         TEXT[],
  pending          BOOLEAN DEFAULT false,
  created_at       TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE plaid_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users own their transactions" ON plaid_transactions FOR ALL USING (auth.uid()::text = user_id);
```

## Step 4: Activate in the App
In `src/lib/plaid.js`, change:
```js
const PLAID_DISABLED = true;
// → 
const PLAID_DISABLED = false;
```

## Step 5: Wire Up PlaidLink Component
In `src/screens/more/AccountsScreen.jsx`, the `handleConnect` function already calls `initPlaidLink()`.
After it returns a token, wrap with the SDK:

```jsx
import { PlaidLink } from 'react-native-plaid-link-sdk';

// Inside the component:
{linkToken && (
  <PlaidLink
    tokenConfig={{ token: linkToken, noLoadingState: false }}
    onSuccess={(success) => onPlaidSuccess(success.publicToken, success.metadata)}
    onExit={(exit) => console.log('Plaid exit:', exit)}
  />
)}
```

## Step 6: Go to Production
1. Apply for Plaid Production access at dashboard.plaid.com
2. Replace sandbox keys with production keys
3. Update `PLAID_ENV=production` in Supabase secrets
4. Set `plaidEnv: "production"` in app.json

## App Store Submission Checklist
- [ ] Replace all `YOUR_*` placeholders in app.json
- [ ] Create EAS account: `npm install -g eas-cli && eas login`
- [ ] Configure EAS: `eas build:configure`
- [ ] Build for review: `eas build --platform ios --profile production`
- [ ] Submit: `eas submit --platform ios`
- [ ] Add privacy manifest (required for iOS 17+)
- [ ] Plaid requires App Privacy disclosures in App Store listing

## Git Setup
```bash
# First time
git init
git remote add origin https://github.com/JoeCordato/cordato-mobile.git
echo "node_modules/\n.expo/\n*.env\nandroid/\nios/\n.env.local" > .gitignore
git add .
git commit -m "Initial commit — full foundation + Plaid-ready"
git branch -M main
git push -u origin main

# Push updates
git add .
git commit -m "your message"
git push
```
