# XFarma AI - Smart Farmer Assistant

A professional, full-stack AI-powered web application designed for farmers to detect crop diseases, receive fertilizer recommendations, view market prices, and get intelligent weather advisory.

## Features

- **🌿 Crop Disease Detection**: Upload leaf images to diagnose diseases using AI (Convolutional Neural Networks).
- **🌱 Fertilizer Guide**: Rule-based smart fertilizer recommendations.
- **📈 Market Price Prediction**: 7-day trend forecasts using Scikit-Learn Regression models.
- **🌦️ Smart Weather**: Hyper-local weather advisory tailored to farming.
- **🎤 Multilingual Voice Assistant**: Navigate features hands-free using Web Speech API (supports Hindi & English commands).

## Technology Stack

- **Frontend**: React.js (Vite), React Router, Chart.js, Lucide Icons, Modern Vanilla CSS Toolkit.
- **Backend**: Python Flask, TensorFlow/Keras (CNN Model), Scikit-Learn (Regression Model), Pandas, Numpy.

## Getting Started

### 1. Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
python app.py
```
> **Note**: If TensorFlow is not available, the backend automatically enters "fallback mock" mode allowing UI testing without heavy ML libraries.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### 3. ML Models Documentation

The `ml-model` directory contains scripts `train_disease.py` and `train_price.py`. Run these scripts inside the activated backend virtual environment to generate new `.h5` and `.pkl` models which the Flask app will automatically load upon restart.

---
*Designed for accessibility, premium aesthetic, and real-world farm deployment.*
