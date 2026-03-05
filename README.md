# CarIQ 🚗💡

**CarIQ** is an AI-powered vehicle damage estimation application. It allows users to take photos of vehicle damage, analyzes them using AI (simulated for this MVP), and provides an estimated repair cost along with nearby repair center recommendations.

## 🚀 Features

*   **User Authentication**: Secure Login & Signup powered by **Supabase Auth**.
*   **Damage Assessment**:
    *   Capture photos via Camera or Gallery.
    *   Uploads to **Supabase Storage**.
    *   **AI Analysis**: Detects damage type (e.g., "bumper_dent") and estimates cost.
*   **Dashbaord**: View past assessments and their status.
*   **Repair Locator**: Interactive map showing nearby repair centers (powered by **Mapbox** / **Expo Maps**).
*   **Premium UI**: Modern dark-themed interface with gradients and glassmorphism.

## 🛠 Tech Stack

*   **Frontend**: React Native (Expo), React Native Paper, Expo Router.
*   **Backend**: Supabase (PostgreSQL, Auth, Storage).
*   **AI**: Mocked service (Ready for Hugging Face integration).
*   **Maps**: React Native Maps.

## 🏃‍♂️ Getting Started

### Prerequisites
*   Node.js & npm
*   Expo Go app on your phone (or Android/iOS Simulator)

### Installation

1.  Clone the repository.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Set up environment variables in `.env`:
    ```
    EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
    EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
    ```
4.  Start the app:
    ```bash
    npx expo start -c
    ```

## 📸 Screenshots

(Screenshots of Landing, Login, Dashboard, and Assessment Details would go here)

## 🔮 Future Improvements

*   Connect real Python AI service hosted on Hugging Face.
*   Implement real-time parts pricing API.
*   Add PDF report generation.
