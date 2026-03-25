# Rent a Room PH

A property management web application for managing rooms, tenants, and payments.

## Tech Stack

- **Frontend**: React 18 + Vite
- **Styling**: Tailwind CSS
- **Backend**: Firebase (Authentication + Firestore)
- **Animation**: Framer Motion

## Getting Started

### 1. Clone and Install

```bash
npm install
```

### 2. Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication (Email/Password)
3. Create a Firestore database
4. Copy your Firebase config to a new `.env` file (see `.env.example`)

### 3. Run Development Server

```bash
npm run dev
```

### 4. Build for Production

```bash
npm run build
```

## Login Credentials

- **Email**: `admin@rentaroom.ph`
- **Password**: `0908262004`

> Create this user in Firebase Console under Authentication.

## Features

- Dashboard with occupancy stats and recent activity
- Room management (add, edit, delete)
- Tenant management with room assignment
- Payment tracking and history
- Notifications system
- Quarterly and monthly payment views

## Project Structure

```
src/
├── api/           # Firebase API client
├── components/    # Reusable UI components
├── context/       # React context (Auth)
├── pages/         # Page components
├── services/      # Firebase services
└── App.jsx        # Main app component
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run test` - Run tests
