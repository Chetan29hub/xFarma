# XFarma AI - Smart Farmer Assistant

XFarma AI is a full-stack agricultural assistant web application designed for farmers to detect crop diseases, receive fertilizer recommendations, view market prices, and get weather-based guidance.

## Features

- Crop disease detection using AI-based image analysis
- Fertilizer guidance for common crop needs
- Market price insights and forecasting
- Weather-based advisory for farming decisions
- Multilingual support for Hindi and English

## Tech Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Python, Flask
- ML: TensorFlow/Keras, Scikit-Learn, Pandas, NumPy

## Getting Started

### Backend Setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### ML Models

The ml-model folder contains training scripts for disease and price prediction. These scripts can be used to generate new model files for the backend.

## Environment Variables

Create a backend/.env file and add any required API keys, for example:

```env
OPENWEATHER_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here
```

## Notes

- Do not commit secret keys or local environment files to GitHub.
- The backend can fall back to mock responses if heavy ML dependencies are unavailable.
