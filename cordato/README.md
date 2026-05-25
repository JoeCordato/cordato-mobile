# Cordato & Company — Mobile App

Premium personal finance management. React Native + Expo.

---

## Stack

| Layer | Tech |
|-------|------|
| Framework | React Native (Expo ~51) |
| Auth | Clerk (`@clerk/clerk-expo`) |
| Database | Supabase (`fbrqvybcvvpibxxwtzcc.supabase.co`) |
| Payments | Stripe |
| Market Data | Finnhub |
| State | Zustand |
| Navigation | React Navigation v6 (bottom tabs + native stack) |

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Add your keys

**`app.json`** — add your Clerk publishable key:
```json
"extra": {
  "clerkPublishableKey": "pk_test_XXXXXXXXXXXXXXXX"
}
```

**`src/lib/supabase.js`** — add your Supabase anon key:
```js
const SUPABASE_ANON_KEY = 'eyJ...your_key...';
```

**Clerk → Supabase JWT template** (required for RLS):
- In Clerk dashboard: JWT Templates → New → Supabase
- Name it `supabase`
- This enables `getAuthedClient()` in the app

### 3. Run
```bash
npx expo start
```
Scan the QR code with Expo Go, or press `i` (iOS simulator) / `a` (Android emulator).

---

## Project Structure

```
src/
├── lib/
│   ├── theme.js          ← Colors, Typography, Spacing, Radius, Shadow
│   ├── supabase.js       ← Supabase client + Clerk bridge
│   └── finnhub.js        ← Finnhub market data API
├── store/
│   └── appStore.js       ← Zustand global state
├── hooks/
│   └── useFinancialData.js ← Data-fetching hooks
├── navigation/
│   └── MainNavigator.jsx ← Bottom tabs + all stacks
├── components/
│   └── common/index.jsx  ← Card, AmountText, Badge, ProgressBar, etc.
└── screens/
    ├── HomeScreen.jsx     ← ✅ Full dashboard
    ├── TransactionsScreen.jsx
    ├── BudgetScreen.jsx
    ├── WealthScreen.jsx
    ├── MoreScreen.jsx
    ├── auth/
    │   ├── SignInScreen.jsx
    │   └── SignUpScreen.jsx
    └── more/
        ├── BillsScreen.jsx
        ├── GoalsScreen.jsx
        ├── DebtScreen.jsx
        ├── SubscriptionsScreen.jsx
        ├── MarketsScreen.jsx
        ├── ToolsScreen.jsx
        └── SettingsScreen.jsx
```

---

## Supabase Tables Expected

The app queries these tables (matching your web app schema):

| Table | Key columns |
|-------|------------|
| `transactions` | `id, user_id, amount, description, category, date, merchant` |
| `accounts` | `id, user_id, name, type, balance` |
| `savings_goals` | `id, user_id, name, emoji, current, target` |
| `bills` | `id, user_id, name, amount, due_date` |
| `subscriptions` | `id, user_id, name, amount, is_active` |
| `debts` | `id, user_id, name, balance, interest_rate` |

---

## Next Screens to Build (in order)

1. `SignInScreen` + `SignUpScreen` — Clerk UI components
2. `TransactionsScreen` — full list + filters + search
3. `AddTransactionScreen` — modal form
4. `BudgetScreen` — category budgets + progress
5. `WealthScreen` — net worth chart + accounts list
6. `MoreScreen` — hub grid for sub-screens
7. `MarketsScreen` — Finnhub live prices + news
8. `GoalsScreen`, `BillsScreen`, `DebtScreen`, `SubscriptionsScreen`
9. `SettingsScreen` — profile, notifications, Clerk account

---

## Design System

See `src/lib/theme.js` for the full token set.

Primary palette:
- **Background:** `#0A1628` (deep navy)
- **Card:** `#111E35`
- **Accent:** `#4B7BF5` (blue)
- **Positive:** `#22C55E` (green)
- **Negative:** `#EF4444` (red)
