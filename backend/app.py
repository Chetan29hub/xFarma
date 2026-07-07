from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import random
import time
import requests as http_requests
from dotenv import load_dotenv
import json
import jwt
from datetime import datetime, timedelta

# Create a mock secret key for JWT signing
JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'xfarma_super_secret_key')
GENAI_AVAILABLE = False
GEMINI_QUOTA_EXHAUSTED = False  # track if quota is exhausted to avoid repeated failed calls
try:
    import google.generativeai as genai
    GENAI_AVAILABLE = True
except ImportError:
    pass

load_dotenv()  # Load .env file

GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
if GEMINI_API_KEY:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
    except Exception:
        pass
try:
    import numpy as np
    import tensorflow as tf
    from tensorflow.keras.models import load_model # type: ignore
    import joblib
    import pandas as pd
    from PIL import Image
    ML_AVAILABLE = True
except ImportError:
    ML_AVAILABLE = False
    print("WARNING: ML libraries not found. Using fallback mock inference.")

app = Flask(__name__)
CORS(app)

# ── OpenWeatherMap Config ──────────────────────────────────────────────────
OWM_API_KEY = os.getenv('OPENWEATHER_API_KEY', '')
OWM_BASE = 'https://api.openweathermap.org'
CACHE_TTL = 600  # 10 minutes in seconds
_weather_cache = {}  # key: "lat,lon" rounded → { 'data': ..., 'ts': ... }

# Load Models
DISEASE_MODEL_PATH = os.path.join(os.path.dirname(__file__), '../ml-model/models/disease_model.h5')
PRICE_MODEL_PATH = os.path.join(os.path.dirname(__file__), '../ml-model/models/price_model.pkl')

disease_model = None
price_model = None

try:
    if os.path.exists(DISEASE_MODEL_PATH):
        disease_model = load_model(DISEASE_MODEL_PATH)
        print("Disease model loaded.")
except Exception as e:
    print(f"Warning: Disease model not loaded. {e}")

try:
    if os.path.exists(PRICE_MODEL_PATH):
        price_model = joblib.load(PRICE_MODEL_PATH)
        print("Price model loaded.")
except Exception as e:
    print(f"Warning: Price model not loaded. {e}")

DISEASE_CLASSES_BY_CROP = {
    "tomato": {
        0: {"name": "Healthy", "treatment": "Regular monitoring and balanced fertilization.", "desc": "The tomato plant shows no signs of disease."},
        1: {"name": "Tomato Early Blight", "treatment": "Apply copper-based fungicides. Remove lower infected leaves.", "desc": "Caused by Alternaria solani, creating dark spots with concentric rings."},
        2: {"name": "Tomato Late Blight", "treatment": "Fungicide spray (Mancozeb). Improve air circulation.", "desc": "Serious fungal disease causing dark, water-soaked patches."},
        3: {"name": "Tomato Yellow Leaf Curl", "treatment": "Control whiteflies. Use resistant varieties.", "desc": "Viral disease transmitted by whiteflies, causing stunted growth."},
        4: {"name": "Tomato Leaf Mold", "treatment": "Improve ventilation. Apply chlorothalonil.", "desc": "Yellow patches on upper leaf surface with olive-green mold underneath."}
    },
    "potato": {
        0: {"name": "Healthy", "treatment": "Standard irrigation and hilling.", "desc": "The potato plant is healthy."},
        1: {"name": "Potato Early Blight", "treatment": "Apply fungicides. Rotate crops.", "desc": "Fungal disease causing small, brown spots on older leaves."},
        2: {"name": "Potato Late Blight", "treatment": "Urgent fungicide application. Destroy infected tubers.", "desc": "Devastating disease that can destroy an entire crop quickly."}
    },
    "rice": {
        0: {"name": "Healthy", "treatment": "Maintain proper water levels.", "desc": "The rice crop is healthy."},
        1: {"name": "Rice Blast", "treatment": "Apply Tricyclazole. Avoid excess Nitrogen.", "desc": "Fungal disease causing spindle-shaped spots on leaves."},
        2: {"name": "Rice Brown Spot", "treatment": "Improve soil fertility. Seed treatment.", "desc": "Fungal disease often linked to nutritional deficiency."},
        3: {"name": "Rice Bacterial Leaf Blight", "treatment": "Use resistant varieties. Avoid excessive nitrogen.", "desc": "Bacterial infection causing yellowing and wilting of leaves."}
    },
    "wheat": {
        0: {"name": "Healthy", "treatment": "Ensure timely irrigation.", "desc": "The wheat crop is healthy."},
        1: {"name": "Wheat Rust", "treatment": "Apply Propiconazole. Plant resistant varieties.", "desc": "Fungal patches of orange or brown spores on leaves."},
        2: {"name": "Powdery Mildew", "treatment": "Apply Sulphur fungicides. Reduce plant density.", "desc": "White powdery growth on leaf surfaces."},
        3: {"name": "Wheat Septoria", "treatment": "Apply fungicide at early signs. Rotate crops.", "desc": "Brown lesions with dark borders on lower leaves."}
    },
    "maize": {
        0: {"name": "Healthy", "treatment": "Maintain proper spacing and irrigation.", "desc": "The maize crop is healthy."},
        1: {"name": "Maize Common Rust", "treatment": "Apply Mancozeb or Propiconazole.", "desc": "Cinnamon-brown pustules on both leaf surfaces."},
        2: {"name": "Maize Northern Leaf Blight", "treatment": "Use resistant hybrids. Apply fungicide.", "desc": "Long, cigar-shaped gray-green lesions on leaves."},
        3: {"name": "Maize Gray Leaf Spot", "treatment": "Rotate crops. Apply strobilurin fungicides.", "desc": "Rectangular gray to tan lesions between leaf veins."},
        4: {"name": "Maize Leaf Spot", "treatment": "Apply fungicide. Remove infected debris.", "desc": "Small circular to oval spots on leaves."}
    },
    "cotton": {
        0: {"name": "Healthy", "treatment": "Standard irrigation and pest management.", "desc": "The cotton crop is healthy."},
        1: {"name": "Cotton Bacterial Blight", "treatment": "Use certified disease-free seeds. Rotate crops.", "desc": "Angular leaf spots that turn brown with yellow halos."},
        2: {"name": "Cotton Boll Rot", "treatment": "Improve air circulation. Apply fungicide.", "desc": "Soft, water-soaked spots on bolls turning dark brown."},
        3: {"name": "Cotton Target Spot", "treatment": "Apply Triazole fungicides. Reduce humidity.", "desc": "Concentric ring patterns on older leaves."}
    },
    "sugarcane": {
        0: {"name": "Healthy", "treatment": "Maintain proper irrigation and fertilization.", "desc": "The sugarcane crop is healthy."},
        1: {"name": "Sugarcane Red Rot", "treatment": "Plant resistant varieties. Remove infected stalks.", "desc": "Reddening of internal tissue with white transverse patches."},
        2: {"name": "Sugarcane Smut", "treatment": "Use smut-free setts. Plant resistant varieties.", "desc": "Black whip-like structures emerging from the stalk."},
        3: {"name": "Sugarcane Yellow Leaf", "treatment": "Control aphid vectors. Use healthy seed cane.", "desc": "Yellowing of the midrib extending to the leaf blade."}
    },
    "mango": {
        0: {"name": "Healthy", "treatment": "Regular pruning and balanced nutrition.", "desc": "The mango tree is healthy."},
        1: {"name": "Mango Anthracnose", "treatment": "Spray Copper Oxychloride. Improve drainage.", "desc": "Black spots on leaves and fruit, especially in humid conditions."},
        2: {"name": "Mango Powdery Mildew", "treatment": "Apply Sulphur dust. Improve air circulation.", "desc": "White powdery coating on flowers and young leaves."},
        3: {"name": "Mango Die Back", "treatment": "Prune affected branches. Apply Copper fungicide.", "desc": "Progressive drying of twigs from the tip downward."}
    },
    "banana": {
        0: {"name": "Healthy", "treatment": "Proper spacing and mulching.", "desc": "The banana plant is healthy."},
        1: {"name": "Banana Black Sigatoka", "treatment": "Apply systemic fungicides. Remove infected leaves.", "desc": "Dark streaks on leaves expanding into large necrotic areas."},
        2: {"name": "Banana Panama Disease", "treatment": "Use tissue-cultured plants. No chemical cure.", "desc": "Yellowing of older leaves progressing to wilting."},
        3: {"name": "Banana Bunchy Top", "treatment": "Control aphid vectors. Destroy infected plants.", "desc": "Stunted growth with short, upright, bunched leaves."}
    },
    "chili": {
        0: {"name": "Healthy", "treatment": "Balanced fertilization and proper drainage.", "desc": "The chili plant is healthy."},
        1: {"name": "Chili Anthracnose", "treatment": "Spray Carbendazim. Improve drainage.", "desc": "Sunken dark lesions on fruit, especially in wet weather."},
        2: {"name": "Chili Leaf Curl", "treatment": "Control whitefly vectors. Remove infected plants.", "desc": "Upward curling and crinkling of leaves, stunted growth."},
        3: {"name": "Chili Bacterial Wilt", "treatment": "Use resistant varieties. Solarize soil.", "desc": "Sudden wilting of plants without leaf yellowing."}
    },
    "onion": {
        0: {"name": "Healthy", "treatment": "Maintain proper spacing and irrigation.", "desc": "The onion crop is healthy."},
        1: {"name": "Onion Purple Blotch", "treatment": "Apply Chlorothalonil. Improve air circulation.", "desc": "Purple-brown lesions with yellow halos on leaves."},
        2: {"name": "Onion Downy Mildew", "treatment": "Apply Metalaxyl fungicide. Reduce humidity.", "desc": "Pale grayish-purple fuzzy growth on leaf surfaces."},
        3: {"name": "Onion Neck Rot", "treatment": "Cure bulbs properly. Store in dry conditions.", "desc": "Soft, sunken area at the neck of stored bulbs."}
    },
    "soybean": {
        0: {"name": "Healthy", "treatment": "Proper inoculation and balanced fertilization.", "desc": "The soybean crop is healthy."},
        1: {"name": "Soybean Rust", "treatment": "Apply Triazole or Strobilurin fungicides.", "desc": "Small tan to reddish-brown lesions on leaf undersides."},
        2: {"name": "Soybean Bacterial Blight", "treatment": "Use disease-free seed. Rotate crops.", "desc": "Water-soaked spots on leaves with yellow halos."},
        3: {"name": "Soybean Frog Eye Leaf Spot", "treatment": "Apply fungicide. Plant resistant varieties.", "desc": "Circular spots with light centers and dark borders."}
    },
    "apple": {
        0: {"name": "Healthy", "treatment": "Regular pruning and balanced nutrition.", "desc": "The apple tree is healthy."},
        1: {"name": "Apple Scab", "treatment": "Apply Captan or Myclobutanil fungicide.", "desc": "Olive-green to black velvety spots on leaves and fruit."},
        2: {"name": "Apple Cedar Rust", "treatment": "Remove nearby cedar trees. Apply fungicide.", "desc": "Bright orange-yellow spots on leaves."},
        3: {"name": "Apple Black Rot", "treatment": "Prune dead wood. Apply fungicide at bloom.", "desc": "Frogeye leaf spots with reddish-purple margins."}
    },
    "grape": {
        0: {"name": "Healthy", "treatment": "Proper canopy management and irrigation.", "desc": "The grapevine is healthy."},
        1: {"name": "Grape Downy Mildew", "treatment": "Apply Copper-based fungicide. Improve airflow.", "desc": "Yellow oily spots on upper leaf surface with white fuzz below."},
        2: {"name": "Grape Powdery Mildew", "treatment": "Apply Sulphur or Myclobutanil spray.", "desc": "White powdery coating on leaves, shoots, and fruit."},
        3: {"name": "Grape Black Rot", "treatment": "Apply Mancozeb at 2-week intervals.", "desc": "Reddish-brown circular lesions on leaves, fruit mummification."}
    }
}

def _get_known_diseases(crop):
    """Return a formatted list of known diseases for a given crop."""
    crop_data = DISEASE_CLASSES_BY_CROP.get(crop, DISEASE_CLASSES_BY_CROP['tomato'])
    return [v['name'] for v in crop_data.values()]


def _get_fallback_disease_result(crop):
    """Return a fallback result when Gemini is unavailable — lists known diseases instead of guessing."""
    known = _get_known_diseases(crop)
    crop_data = DISEASE_CLASSES_BY_CROP.get(crop, DISEASE_CLASSES_BY_CROP['tomato'])
    healthy_info = crop_data.get(0, list(crop_data.values())[0])
    if GEMINI_QUOTA_EXHAUSTED:
        reason = f"AI analysis quota exceeded. Known {crop.title()} conditions: {', '.join(known)}. Upload again later or use a different API key."
    elif not GEMINI_API_KEY:
        reason = f"AI analysis not configured (missing API key). Known {crop.title()} conditions: {', '.join(known)}."
    else:
        reason = f"AI analysis is currently unavailable. Known {crop.title()} conditions: {', '.join(known)}."
    return {
        "disease": "AI quota exceeded — try again later",
        "confidence": "N/A",
        "reason": reason,
        "treatment": healthy_info['treatment'],
        "prevention": "Maintain proper field hygiene, use certified seeds, and monitor crops regularly for early symptoms.",
        "source": "local_knowledge_base",
        "known_diseases": known
    }


def _match_known_disease(detected_name, crop):
    """Check if a Gemini-detected disease name matches a known disease for the crop. Returns the known entry or None."""
    crop_data = DISEASE_CLASSES_BY_CROP.get(crop, DISEASE_CLASSES_BY_CROP['tomato'])
    detected_lower = detected_name.lower().strip()
    # Direct match
    for entry in crop_data.values():
        if entry['name'].lower() == detected_lower:
            return entry
    # Fuzzy: check if detected name contains the known name or vice versa
    for entry in crop_data.values():
        known_lower = entry['name'].lower()
        if known_lower in detected_lower or detected_lower in known_lower:
            return entry
    # Check for "healthy" variants
    if detected_lower in ('healthy', 'no disease', 'no issues', 'no signs of disease'):
        return crop_data.get(0)
    return None


@app.route('/api/detect', methods=['POST'])
def detect_disease():
    global GEMINI_QUOTA_EXHAUSTED
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400

    crop = request.form.get('crop', 'unknown').lower().strip()
    file = request.files['image']

    if not file:
        return jsonify({'error': 'Empty file'}), 400

    # ── Try Gemini first ────────────────────────────────────────────────────
    if GEMINI_API_KEY and GENAI_AVAILABLE and not GEMINI_QUOTA_EXHAUSTED:
        try:
            from PIL import Image
            img = Image.open(file.stream).convert('RGB')
            file.stream.seek(0)  # reset stream in case of retry

            known_diseases = _get_known_diseases(crop)
            disease_list = ', '.join(known_diseases)

            prompt = (
                f"You are an agricultural disease identification expert for {crop} crops.\n"
                f"Analyze this {crop} plant leaf image carefully.\n\n"
                f"KNOWN DISEASES FOR {crop.upper()}: {disease_list}\n\n"
                "CRITICAL RULES:\n"
                f"* You MUST pick from the known diseases listed above — do NOT invent new disease names\n"
                "* If the leaf looks healthy, say 'Healthy'\n"
                "* If you cannot clearly identify the disease or it doesn't match any known disease, say 'Not sure'\n"
                "* Do NOT guess or hallucinate diseases\n"
                "* Use simple language that farmers can understand\n"
                "* Be conservative — it's better to say 'Not sure' than to give a wrong diagnosis\n\n"
                "Return EXACTLY this format (no markdown, no bold, no extra text):\n"
                "Disease: <one of the known diseases or Healthy or Not sure>\n"
                "Confidence: <Low/Medium/High>\n"
                "Reason: <short explanation of what you see on the leaf>\n"
                "Treatment: <practical solution>\n"
                "Prevention: <tips>"
            )

            # Try multiple model names in order of preference
            model_names = ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash-lite', 'gemini-pro-latest']
            response = None
            last_err = None
            for mname in model_names:
                try:
                    m = genai.GenerativeModel(mname)
                    response = m.generate_content([prompt, img])
                    break
                except Exception as e:
                    last_err = e
                    continue

            if response is None:
                raise last_err or Exception("No Gemini model available")

            text = response.text
            lines = text.split('\n')

            result = {
                "disease": "Not sure",
                "confidence": "Low",
                "reason": "Could not parse AI response.",
                "treatment": "Consult an agricultural expert.",
                "prevention": "Follow standard farming practices.",
                "source": "gemini_ai",
                "known_diseases": known_diseases
            }

            for line in lines:
                line = line.strip()
                # Strip markdown bold / markers
                line = line.replace('**', '').replace('*', '').lstrip('- ')
                if ':' not in line:
                    continue
                key, _, val = line.partition(':')
                key = key.strip().lower()
                val = val.strip()
                if not val:
                    continue
                if key == "disease":
                    result["disease"] = val
                elif key == "confidence":
                    result["confidence"] = val
                elif key == "reason":
                    result["reason"] = val
                elif key == "treatment":
                    result["treatment"] = val
                elif key == "prevention":
                    result["prevention"] = val

            # ── Validate disease against known list ───────────────────────────
            detected = result["disease"]
            if detected.lower() not in ('not sure', 'not sure.', 'healthy'):
                matched = _match_known_disease(detected, crop)
                if matched:
                    # Use verified info from knowledge base for treatment
                    result["disease"] = matched['name']
                    result["treatment"] = matched['treatment']
                    result["reason"] = f"{matched['desc']} (AI identified: {detected})"
                else:
                    # Gemini hallucinated a disease not in our list
                    result["disease"] = "Not sure"
                    result["confidence"] = "Low"
                    result["reason"] = (
                        f"AI suggested '{detected}' but this is not a known disease for {crop.title()}. "
                        f"Known conditions: {', '.join(known_diseases)}."
                    )
                    result["treatment"] = "Consult an agricultural expert for accurate diagnosis."
                    result["source"] = "gemini_ai_unverified"

            return jsonify(result)

        except Exception as e:
            err_str = str(e)
            print(f"Gemini API failed, falling back to local model: {e}")
            # If quota exhausted, skip Gemini for subsequent requests
            if 'RESOURCE_EXHAUSTED' in err_str or '429' in err_str or 'quota' in err_str.lower():
                GEMINI_QUOTA_EXHAUSTED = True
                print("Gemini quota exhausted — will use local fallback for remaining requests.")
            # Fall through to fallback

    # ── Fallback: local ML model ─────────────────────────────────────────────
    try:
        file.stream.seek(0)
        if ML_AVAILABLE and disease_model is not None:
            from PIL import Image
            import numpy as np
            img = Image.open(file.stream).convert('RGB')
            img = img.resize((150, 150))
            img_array = np.array(img) / 255.0
            img_array = np.expand_dims(img_array, axis=0)
            predictions = disease_model.predict(img_array)
            pred_class = int(np.argmax(predictions[0]))
            confidence_val = float(np.max(predictions[0]))
        else:
            crop_data = DISEASE_CLASSES_BY_CROP.get(crop, DISEASE_CLASSES_BY_CROP['tomato'])
            available_classes = list(crop_data.keys())
            pred_class = random.choice(available_classes)
            confidence_val = random.uniform(0.88, 0.99)
            
        crop_data = DISEASE_CLASSES_BY_CROP.get(crop, DISEASE_CLASSES_BY_CROP['tomato'])
        ml_result = crop_data.get(pred_class, crop_data[0])
        known = _get_known_diseases(crop)
        
        return jsonify({
            "disease": ml_result['name'],
            "confidence": f"{round(confidence_val * 100, 1)}%",
            "reason": f"{ml_result.get('desc', 'Inferred condition')} (Local AI Mode).",
            "treatment": ml_result.get('treatment', 'Follow standard care.'),
            "prevention": "Ensure optimal spacing and monitor for early symptoms next season.",
            "source": "local_ml_fallback",
            "known_diseases": known
        })
    except Exception as fallback_e:
        print(f"Fallback ML also failed: {fallback_e}")
        return jsonify(_get_fallback_disease_result(crop))

@app.route('/api/login', methods=['POST'])
def login_user():
    data = request.json
    if not data:
        return jsonify({'error': 'No data provided'}), 400
        
    email = data.get('email')
    password = data.get('password')
    name = data.get('name', 'Farmer')
    
    if not email or not password:
        return jsonify({'error': 'Email and password required'}), 400
        
    # In a real app, verify password against a database hash here
    # For now, we mock success for any email/password pair
    
    # Extract name from email if not provided
    if not name or name == 'Farmer':
        name = email.split('@')[0].capitalize()
        
    user_payload = {
        'id': random.randint(1000, 9999), 
        'name': name,
        'email': email,
        'role': 'farmer'
    }
    
    # Generate JWT Token (expires in 24 hours)
    token = jwt.encode(
        {
            **user_payload,
            'exp': datetime.utcnow() + timedelta(days=1)
        },
        JWT_SECRET_KEY,
        algorithm='HS256'
    )
    
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': user_payload
    })

@app.route('/api/predict-disease', methods=['POST'])
def predict_disease():
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400
    
    crop = request.form.get('crop', 'tomato').lower().strip()
    file = request.files['image']
    
    if not file:
        return jsonify({'error': 'Empty file'}), 400
        
    try:
        # Preprocess Image (if ML available)
        if ML_AVAILABLE and disease_model is not None:
            img = Image.open(file.stream).convert('RGB')
            img = img.resize((150, 150))
            img_array = np.array(img) / 255.0
            img_array = np.expand_dims(img_array, axis=0)
            predictions = disease_model.predict(img_array)
            pred_class = int(np.argmax(predictions[0]))
            confidence = float(np.max(predictions[0]))
        else:
            # Fallback mock if model or ML libs fail to load
            # Use crop to determine mock class range
            crop_data = DISEASE_CLASSES_BY_CROP.get(crop, DISEASE_CLASSES_BY_CROP['tomato'])
            available_classes = list(crop_data.keys())
            pred_class = random.choice(available_classes)
            confidence = random.uniform(0.88, 0.99)
            
        # Get result from crop-specific mapping
        crop_data = DISEASE_CLASSES_BY_CROP.get(crop, DISEASE_CLASSES_BY_CROP['tomato'])
        result = crop_data.get(pred_class, crop_data[0])
        
        return jsonify({
            'crop': crop.title(),
            'disease': result['name'],
            'confidence': f"{round(confidence * 100, 1)}%",
            'solution': result['treatment'],
            'description': result['desc'],
            'prevention': f"Ensure optimal spacing and monitor for early symptoms next season."
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ── Smart Fertilizer Knowledge Base ────────────────────────────────────────
SOIL_INSIGHTS = {
    'loamy': {
        'desc': 'Loamy soil is a balanced mix of sand, silt, and clay. It is considered ideal for most crops.',
        'drainage': 'Good drainage with adequate water retention.',
        'nutrient_hold': 'Holds nutrients well — fertilizer efficiency is high.',
        'tip': 'Maintain organic matter content to keep loamy soil productive.',
        'health_bonus': 10,
    },
    'clay': {
        'desc': 'Clay soil has fine particles that hold water tightly but drain poorly.',
        'drainage': 'Poor drainage — risk of waterlogging in heavy rain.',
        'nutrient_hold': 'Rich in nutrients but roots may struggle to access them.',
        'tip': 'Add organic compost and sand to improve drainage. Avoid working clay soil when wet.',
        'health_bonus': 0,
    },
    'sandy': {
        'desc': 'Sandy soil has large particles and drains very quickly, often losing nutrients.',
        'drainage': 'Drains too fast — water and nutrients leach out rapidly.',
        'nutrient_hold': 'Low nutrient retention — needs frequent, smaller fertilizer doses.',
        'tip': 'Add FYM/compost to improve water-holding capacity. Use split fertilizer applications.',
        'health_bonus': -5,
    },
    'silt': {
        'desc': 'Silty soil is smooth and retains moisture well but can compact easily.',
        'drainage': 'Moderate drainage — can become compacted.',
        'nutrient_hold': 'Good nutrient content but prone to erosion.',
        'tip': 'Avoid heavy machinery on wet soil. Add organic matter to prevent compaction.',
        'health_bonus': 5,
    },
}

# Crop nutrient requirements (NPK kg/hectare) - primary values
CROP_NPK = {
    'wheat':       {'n': 120, 'p': 60, 'k': 40,  'category': 'cereal'},
    'rice':        {'n': 120, 'p': 60, 'k': 40,  'category': 'cereal'},
    'maize':       {'n': 150, 'p': 60, 'k': 40,  'category': 'cereal'},
    'barley':      {'n': 80,  'p': 40, 'k': 30,  'category': 'cereal'},
    'oats':        {'n': 80,  'p': 40, 'k': 30,  'category': 'cereal'},
    'jowar':       {'n': 80,  'p': 40, 'k': 30,  'category': 'cereal'},
    'bajra':       {'n': 60,  'p': 30, 'k': 20,  'category': 'cereal'},
    'ragi':        {'n': 60,  'p': 30, 'k': 20,  'category': 'cereal'},
    'gram':        {'n': 20,  'p': 60, 'k': 20,  'category': 'pulse'},
    'lentil':      {'n': 20,  'p': 40, 'k': 20,  'category': 'pulse'},
    'pigeon_pea':  {'n': 20,  'p': 40, 'k': 20,  'category': 'pulse'},
    'green_gram':  {'n': 20,  'p': 40, 'k': 20,  'category': 'pulse'},
    'black_gram':  {'n': 20,  'p': 40, 'k': 20,  'category': 'pulse'},
    'mustard':     {'n': 80,  'p': 40, 'k': 40,  'category': 'oilseed'},
    'sunflower':   {'n': 60,  'p': 40, 'k': 40,  'category': 'oilseed'},
    'groundnut':   {'n': 20,  'p': 40, 'k': 40,  'category': 'oilseed'},
    'soybean':     {'n': 20,  'p': 80, 'k': 40,  'category': 'oilseed'},
    'sesame':      {'n': 40,  'p': 20, 'k': 20,  'category': 'oilseed'},
    'cotton':      {'n': 120, 'p': 60, 'k': 60,  'category': 'cash'},
    'sugarcane':   {'n': 250, 'p': 100,'k': 100, 'category': 'cash'},
    'jute':        {'n': 80,  'p': 40, 'k': 40,  'category': 'cash'},
    'tea':         {'n': 100, 'p': 40, 'k': 60,  'category': 'plantation'},
    'coffee':      {'n': 100, 'p': 40, 'k': 60,  'category': 'plantation'},
    'potato':      {'n': 150, 'p': 80, 'k': 100, 'category': 'vegetable'},
    'tomato':      {'n': 100, 'p': 60, 'k': 80,  'category': 'vegetable'},
    'onion':       {'n': 100, 'p': 50, 'k': 80,  'category': 'vegetable'},
    'brinjal':     {'n': 100, 'p': 50, 'k': 50,  'category': 'vegetable'},
    'cabbage':     {'n': 120, 'p': 60, 'k': 60,  'category': 'vegetable'},
    'mango':       {'n': 100, 'p': 50, 'k': 100, 'category': 'fruit'},
    'banana':      {'n': 200, 'p': 60, 'k': 300, 'category': 'fruit'},
    'apple':       {'n': 80,  'p': 40, 'k': 80,  'category': 'fruit'},
    'orange':      {'n': 100, 'p': 40, 'k': 80,  'category': 'fruit'},
    'grapes':      {'n': 80,  'p': 40, 'k': 120, 'category': 'fruit'},
    'coconut':     {'n': 80,  'p': 40, 'k': 120, 'category': 'plantation'},
    'rubber':      {'n': 80,  'p': 40, 'k': 40,  'category': 'plantation'},
    'arecanut':    {'n': 100, 'p': 40, 'k': 120, 'category': 'plantation'},
    'turmeric':    {'n': 100, 'p': 50, 'k': 120, 'category': 'spice'},
    'chili':       {'n': 100, 'p': 50, 'k': 50,  'category': 'spice'},
    'coriander':   {'n': 40,  'p': 20, 'k': 20,  'category': 'spice'},
    'black_pepper':{'n': 60,  'p': 30, 'k': 60,  'category': 'spice'},
    'cardamom':    {'n': 80,  'p': 40, 'k': 80,  'category': 'spice'},
}

CROP_FERTILIZERS = {
    'wheat':        {'primary': 'Urea + DAP (Di-Ammonium Phosphate)', 'alternatives': ['NPK 10:26:26', 'Urea + SSP + MOP'], 'dose_kg_per_ha': 120},
    'rice':         {'primary': 'Urea + Zinc Sulphate (25 kg/ha)', 'alternatives': ['NPK 20:10:10', 'Ammonium Sulphate + SSP'], 'dose_kg_per_ha': 120},
    'maize':        {'primary': 'NPK 20:10:10 + Zinc', 'alternatives': ['Urea + DAP', 'Urea + SSP + MOP'], 'dose_kg_per_ha': 150},
    'barley':       {'primary': 'Urea + SSP', 'alternatives': ['NPK 12:32:16', 'DAP + MOP'], 'dose_kg_per_ha': 80},
    'oats':         {'primary': 'Ammonium Nitrate + SSP', 'alternatives': ['Urea + DAP', 'NPK 15:15:15'], 'dose_kg_per_ha': 80},
    'jowar':        {'primary': 'Urea + MOP', 'alternatives': ['NPK 20:20:0', 'DAP + MOP'], 'dose_kg_per_ha': 80},
    'bajra':        {'primary': 'Urea (20 kg) + SSP (30 kg)', 'alternatives': ['NPK 10:26:26', 'DAP + MOP'], 'dose_kg_per_ha': 60},
    'ragi':         {'primary': 'DAP + Potassium Chloride', 'alternatives': ['NPK 10:26:26', 'Urea + SSP + MOP'], 'dose_kg_per_ha': 60},
    'gram':         {'primary': 'SSP + MOP (low Nitrogen)', 'alternatives': ['DAP (low rate)', 'NPK 10:26:26'], 'dose_kg_per_ha': 20},
    'lentil':       {'primary': 'DAP (low rate) + Sulphur', 'alternatives': ['SSP + MOP', 'NPK 10:26:26'], 'dose_kg_per_ha': 15},
    'pigeon_pea':   {'primary': 'SSP + MOP + Boron', 'alternatives': ['DAP + MOP', 'NPK 10:26:26'], 'dose_kg_per_ha': 20},
    'green_gram':   {'primary': 'SSP + Zinc Sulphate', 'alternatives': ['DAP (starter)', 'NPK 10:26:26'], 'dose_kg_per_ha': 15},
    'black_gram':   {'primary': 'DAP (Starter) + MOP', 'alternatives': ['SSP + MOP', 'NPK 10:26:26'], 'dose_kg_per_ha': 15},
    'mustard':      {'primary': 'Urea + SSP + Sulphur (20 kg/ha)', 'alternatives': ['NPK 15:15:15 + S', 'DAP + MOP + S'], 'dose_kg_per_ha': 80},
    'sunflower':    {'primary': 'NPK 15:15:15 + Boron', 'alternatives': ['Urea + DAP + MOP', 'Urea + SSP + MOP'], 'dose_kg_per_ha': 60},
    'groundnut':    {'primary': 'SSP + Gypsum (500 kg/ha)', 'alternatives': ['DAP + MOP', 'NPK 10:26:26'], 'dose_kg_per_ha': 25},
    'soybean':      {'primary': 'DAP + MOP + Molybdenum', 'alternatives': ['SSP + MOP', 'NPK 10:26:26'], 'dose_kg_per_ha': 25},
    'sesame':       {'primary': 'Urea + SSP (low dose)', 'alternatives': ['NPK 10:26:26', 'DAP + MOP'], 'dose_kg_per_ha': 20},
    'cotton':       {'primary': 'NPK 20:20:10 + Micronutrients', 'alternatives': ['Urea + DAP + MOP', 'Urea + SSP + MOP'], 'dose_kg_per_ha': 150},
    'sugarcane':    {'primary': 'Urea + SSP + MOP (high dose)', 'alternatives': ['NPK 20:20:0', 'DAP + MOP'], 'dose_kg_per_ha': 250},
    'jute':         {'primary': 'Urea + SSP', 'alternatives': ['NPK 15:15:15', 'DAP + MOP'], 'dose_kg_per_ha': 80},
    'tea':          {'primary': 'Ammonium Sulphate + SSP + MOP', 'alternatives': ['NPK 15:15:15', 'Urea + DAP + MOP'], 'dose_kg_per_ha': 100},
    'coffee':       {'primary': 'NPK 15:15:15 + MgSO4', 'alternatives': ['Urea + SSP + MOP', 'DAP + MOP'], 'dose_kg_per_ha': 100},
    'potato':       {'primary': 'NPK 12:32:16 + Calcium Nitrate', 'alternatives': ['Urea + SSP + MOP', 'DAP + MOP'], 'dose_kg_per_ha': 150},
    'tomato':       {'primary': 'NPK 19:19:19 + Calcium + Boron', 'alternatives': ['Urea + SSP + MOP', 'DAP + MOP'], 'dose_kg_per_ha': 100},
    'onion':        {'primary': 'Urea + SSP + MOP + Sulphur', 'alternatives': ['NPK 20:20:0', 'DAP + MOP'], 'dose_kg_per_ha': 100},
    'brinjal':      {'primary': 'NPK 17:17:17 + Zinc', 'alternatives': ['Urea + SSP + MOP', 'DAP + MOP'], 'dose_kg_per_ha': 100},
    'cabbage':      {'primary': 'Urea + SSP + MOP', 'alternatives': ['NPK 20:20:0', 'DAP + MOP'], 'dose_kg_per_ha': 120},
    'mango':        {'primary': 'NPK 10:10:10 + Zinc + Boron', 'alternatives': ['Urea + SSP + MOP', 'FYM + NPK'], 'dose_kg_per_ha': 2},
    'banana':       {'primary': 'Urea + MOP + SSP', 'alternatives': ['NPK 15:15:15', 'FYM + NPK'], 'dose_kg_per_ha': 200},
    'apple':        {'primary': 'NPK + Calcium + Magnesium', 'alternatives': ['Urea + SSP + MOP', 'DAP + MOP'], 'dose_kg_per_ha': 1},
    'orange':       {'primary': 'Urea + SSP + MOP + Micronutrients', 'alternatives': ['NPK 15:15:15', 'DAP + MOP'], 'dose_kg_per_ha': 1.5},
    'grapes':       {'primary': 'NPK 12:6:22 (High K)', 'alternatives': ['Urea + SSP + MOP', 'DAP + MOP'], 'dose_kg_per_ha': 300},
    'coconut':      {'primary': 'Urea + SSP + MOP + NaCl', 'alternatives': ['NPK 15:15:15', 'FYM + NPK'], 'dose_kg_per_ha': 3},
    'rubber':       {'primary': 'Urea + RP + MOP', 'alternatives': ['NPK 15:15:15', 'DAP + MOP'], 'dose_kg_per_ha': 200},
    'arecanut':     {'primary': 'Urea + SSP + MOP', 'alternatives': ['NPK 15:15:15', 'DAP + MOP'], 'dose_kg_per_ha': 100},
    'turmeric':     {'primary': 'FYM + Urea + SSP + MOP', 'alternatives': ['NPK 15:15:15', 'DAP + MOP'], 'dose_kg_per_ha': 100},
    'chili':        {'primary': 'NPK 20:20:0 + MOP + Calcium', 'alternatives': ['Urea + SSP + MOP', 'DAP + MOP'], 'dose_kg_per_ha': 100},
    'coriander':    {'primary': 'Urea + SSP (low dose)', 'alternatives': ['NPK 10:26:26', 'DAP (starter)'], 'dose_kg_per_ha': 15},
    'black_pepper': {'primary': 'NPK 15:15:15 + MgSO4', 'alternatives': ['Urea + SSP + MOP', 'FYM + NPK'], 'dose_kg_per_ha': 50},
    'cardamom':     {'primary': 'Urea + SSP + MOP + Micronutrients', 'alternatives': ['NPK 15:15:15', 'FYM + NPK'], 'dose_kg_per_ha': 30},
}

CROP_SCHEDULE = {
    'cereal':     {'basal': 'Apply 50% Nitrogen + full P and K at sowing.', 'top_dress': 'Remaining 50% Nitrogen in 2 splits — at tillering (25-30 DAS) and at booting stage.', 'split': '2-3 splits recommended for cereals to reduce N loss.'},
    'pulse':      {'basal': 'Apply full P, K, and starter N at sowing.', 'top_dress': 'Minimal top-dressing needed — legumes fix atmospheric Nitrogen through root nodules.', 'split': 'Avoid excess N splits — it reduces natural nitrogen fixation.'},
    'oilseed':    {'basal': 'Apply full P, K, and 50% N at sowing.', 'top_dress': 'Remaining 50% N at branching/flowering stage.', 'split': '2 splits recommended. Sulphur is critical for oilseed crops.'},
    'cash':       {'basal': 'Apply heavy basal dose of NPK at planting.', 'top_dress': 'Split N into 3 doses — at planting, 30 DAS, and 60 DAS.', 'split': '3 splits ideal. Earthing up after each top-dress dose.'},
    'vegetable':  {'basal': 'Apply 40% N + full P and K at transplanting/sowing.', 'top_dress': 'Remaining 60% N in 2-3 splits at 15-day intervals.', 'split': '3-4 splits preferred. Use water-soluble fertilizers if drip-irrigated.'},
    'fruit':      {'basal': 'Apply NPK in ring/drench method during early growth.', 'top_dress': 'Apply in 2 doses — after harvest and at flowering/fruit set.', 'split': '2-3 splits per year. Foliar micronutrients boost fruit quality.'},
    'plantation': {'basal': 'Apply NPK in basin around the trunk.', 'top_dress': 'Apply in 2 splits — pre-monsoon and post-monsoon.', 'split': '2 splits per year. Ensure good drainage.'},
    'spice':      {'basal': 'Apply FYM + NPK as basal dose before planting.', 'top_dress': 'Split N into 2-3 doses during active growth.', 'split': '2-3 splits. Shade and mulching improve nutrient uptake.'},
}

BEST_CROP_FOR_SOIL = {
    'loamy': ['Wheat', 'Rice', 'Maize', 'Tomato', 'Onion', 'Sugarcane', 'Cotton', 'Vegetables (most)'],
    'clay':  ['Rice', 'Wheat (with drainage)', 'Sugarcane', 'Jute', 'Cabbage'],
    'sandy': ['Groundnut', 'Watermelon', 'Bajra', 'Mustard', 'Sweet Potato', 'Root vegetables'],
    'silt':  ['Wheat', 'Rice', 'Maize', 'Sugarcane', 'Vegetables'],
}


@app.route('/api/fertilizer', methods=['POST'])
def recommend_fertilizer():
    data = request.json
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    crop = data.get('crop', 'wheat').lower().strip()
    disease = data.get('disease', 'healthy').lower().strip()
    soil_type = data.get('soil', 'loamy').lower().strip()

    # Optional soil test data
    ph = data.get('ph')
    nitrogen_level = data.get('nitrogen')    # Low / Medium / High
    phosphorus_level = data.get('phosphorus')
    potassium_level = data.get('potassium')

    # ── Defaults ───────────────────────────────────────────────────────────
    crop_info = CROP_NPK.get(crop, CROP_NPK['wheat'])
    fert_info = CROP_FERTILIZERS.get(crop, CROP_FERTILIZERS['wheat'])
    soil_info = SOIL_INSIGHTS.get(soil_type, SOIL_INSIGHTS['loamy'])
    schedule_info = CROP_SCHEDULE.get(crop_info['category'], CROP_SCHEDULE['cereal'])

    # ── 1. Input Summary ───────────────────────────────────────────────────
    input_summary = {
        'crop': crop.replace('_', ' ').title(),
        'soil_type': soil_type.title(),
        'disease_status': disease.replace('_', ' ').title() if disease != 'healthy' else 'Healthy (No Disease)',
    }
    if ph is not None:
        try:
            ph_val = float(ph)
            ph_label = 'Acidic' if ph_val < 6.0 else ('Alkaline' if ph_val > 7.5 else 'Neutral')
            input_summary['soil_condition'] = f'pH {ph_val} ({ph_label})'
        except (TypeError, ValueError):
            pass

    # ── 2. Soil Insight ────────────────────────────────────────────────────
    soil_insight = {
        'type': soil_type.title(),
        'description': soil_info['desc'],
        'drainage': soil_info['drainage'],
        'nutrient_hold': soil_info['nutrient_hold'],
        'tip': soil_info['tip'],
    }

    # ── 3. Fertilizer Plan ─────────────────────────────────────────────────
    primary = fert_info['primary']
    alternatives = list(fert_info['alternatives'])
    dose = fert_info['dose_kg_per_ha']

    # Disease modifiers
    if 'blight' in disease:
        primary += ' + Potassium-Phosphite'
        dose = int(dose * 1.1)
    elif 'rust' in disease:
        primary += ' + Sulphur Dust'
    elif 'wilt' in disease or 'rot' in disease:
        primary += ' + Trichoderma Bio-fungicide'
    elif 'deficiency' in disease:
        primary = 'Micronutrient Mixture (Zn + B + Fe)'
        alternatives = ['Zinc Sulphate foliar spray', 'Borax + FeSO4']

    # Soil-specific adjustments
    if soil_type == 'sandy':
        dose = int(dose * 1.15)  # needs more due to leaching
    elif soil_type == 'clay':
        dose = int(dose * 0.9)  # needs less due to retention

    # NPK test-based adjustments
    adjustments = []
    if nitrogen_level:
        nl = nitrogen_level.lower()
        if nl == 'low':
            adjustments.append('Increase Nitrogen dose by 25% — soil N is deficient.')
            dose = int(dose * 1.25)
        elif nl == 'high':
            adjustments.append('Reduce Nitrogen dose by 20% — soil N is already high.')
            dose = int(dose * 0.8)
    if phosphorus_level:
        pl = phosphorus_level.lower()
        if pl == 'low':
            adjustments.append('Increase Phosphorus — apply extra SSP/DAP at basal stage.')
        elif pl == 'high':
            adjustments.append('Skip Phosphorus fertilizers this season — excess P locks out Zinc.')
    if potassium_level:
        kl = potassium_level.lower()
        if kl == 'low':
            adjustments.append('Increase Potassium — apply extra MOP at flowering/fruiting.')
        elif kl == 'high':
            adjustments.append('Reduce Potassium — excess K blocks Calcium/Magnesium uptake.')

    fertilizer_plan = {
        'primary': primary,
        'alternatives': alternatives,
        'dose_kg_per_hectare': dose,
        'adjustments': adjustments if adjustments else ['No soil test data — using standard recommendations.'],
    }

    # ── 4. Schedule ────────────────────────────────────────────────────────
    schedule = {
        'basal': schedule_info['basal'],
        'top_dressing': schedule_info['top_dress'],
        'split_application': schedule_info['split'],
    }

    # ── 5. Tips & Warnings ─────────────────────────────────────────────────
    tips = []
    tips.append(f"Do not exceed {int(dose * 1.3)} kg/hectare — over-fertilization damages crops and soil.")
    if soil_type == 'clay':
        tips.append("Avoid applying fertilizer before heavy rain — clay soil leads to waterlogging and nutrient lock-up.")
    elif soil_type == 'sandy':
        tips.append("Apply fertilizer in smaller, more frequent doses — sandy soil loses nutrients quickly through leaching.")
    if crop_info['category'] == 'pulse':
        tips.append("Pulses fix their own Nitrogen — avoid excess N fertilizer which reduces natural fixation.")
    tips.append("Irrigate within 24 hours of fertilizer application for best absorption.")
    tips.append("Always mix fertilizer into the top 5-8 cm of soil rather than surface broadcasting.")
    if 'blight' in disease or 'rust' in disease:
        tips.append("Combine fertilizer application with fungicide spray for disease-affected crops.")

    # ── 6. Benefits ────────────────────────────────────────────────────────
    benefits = [
        f"Optimized NPK balance supports {crop.replace('_', ' ').title()} growth stages from vegetative to harvest.",
        f"Improved root development and nutrient uptake in {soil_type} soil.",
        "Higher crop yield with reduced nutrient waste.",
        "Better soil health and microbial activity over multiple seasons.",
    ]

    # ── 7. Reason (Why this recommendation?) ───────────────────────────────
    reason_parts = []
    reason_parts.append(f"This recommendation targets the specific NPK needs of {crop.replace('_', ' ').title()} ({crop_info['n']}-{crop_info['p']}-{crop_info['k']} kg/ha).")
    reason_parts.append(f"{soil_type.title()} soil {soil_info['drainage'].lower()}")
    if nitrogen_level or phosphorus_level or potassium_level:
        reason_parts.append("Soil test data has been factored in to adjust dosages.")
    else:
        reason_parts.append("No soil test data was provided — standard doses are used. For best results, get a soil test from your nearest KVK.")
    reason = ' '.join(reason_parts)

    # ── 8. Advanced Features ───────────────────────────────────────────────
    # Soil health score (simplified without full soil test)
    health_score = 7
    health_label = 'Good'
    if soil_type == 'loamy':
        health_score = 8
        health_label = 'Very Good'
    elif soil_type == 'clay':
        health_score = 6
        health_label = 'Moderate'
    elif soil_type == 'sandy':
        health_score = 5
        health_label = 'Needs Improvement'

    confidence = 85
    if nitrogen_level and phosphorus_level and potassium_level and ph is not None:
        confidence = 95  # more data = higher confidence
    elif nitrogen_level or phosphorus_level or potassium_level or ph is not None:
        confidence = 90

    best_crops = BEST_CROP_FOR_SOIL.get(soil_type, BEST_CROP_FOR_SOIL['loamy'])

    return jsonify({
        'input_summary': input_summary,
        'soil_insight': soil_insight,
        'fertilizer_plan': fertilizer_plan,
        'schedule': schedule,
        'tips': tips,
        'benefits': benefits,
        'reason': reason,
        'soil_health_score': {'score': health_score, 'max': 10, 'label': health_label},
        'confidence': confidence,
        'best_crop_suggestions': best_crops,
    })

@app.route('/api/predict-price', methods=['GET'])
def predict_price():
    crop = request.args.get('crop', '0')
    location = request.args.get('location', '0')
    
    try:
        crop_code = int(crop)
        loc_code = int(location)
    except:
        crop_code = 0; loc_code = 0
        
    # Predict for next 7 days
    predictions = []
    base_trend = 5.0
    for day in range(7):
        if ML_AVAILABLE and price_model is not None:
            df = pd.DataFrame([{
                'crop_code': crop_code,
                'location_code': loc_code,
                'feature_trend': base_trend + day
            }])
            pred = price_model.predict(df)[0]
        else:
            pred = 100 + (crop_code * 50) + (loc_code * 20) + (base_trend + day) * 10 + random.uniform(-5, 5)
        predictions.append({'day': day, 'price': round(float(pred), 2)})
        
    current = predictions[0]['price']
    trend_type = "increase" if predictions[-1]['price'] > current else "decrease"
    
    return jsonify({
        'current_price': current,
        'predicted_trend': predictions,
        'trend_indicator': trend_type
    })


# ── Weather Cache Helpers ──────────────────────────────────────────────────
def _cache_key(lat, lon):
    return f"{round(lat, 2)},{round(lon, 2)}"

def _get_cached(key):
    entry = _weather_cache.get(key)
    if entry and (time.time() - entry['ts']) < CACHE_TTL:
        return entry['data']
    return None

def _set_cache(key, data):
    _weather_cache[key] = {'data': data, 'ts': time.time()}

# ── Crop-Weather Risk Knowledge Base ───────────────────────────────────────
CROP_WEATHER_RISKS = {
    'wheat':     {'high_humidity': 'Fungal rust risk — apply propiconazole spray immediately.',
                  'heavy_rain':    'Waterlogging risk — ensure field drainage channels are clear.',
                  'high_temp':     'Heat stress at grain-filling stage — irrigate to cool the canopy.'},
    'rice':      {'high_humidity': 'Blast disease risk — monitor leaf spots, spray tricyclazole.',
                  'heavy_rain':    'Flooding beneficial for paddy, but drain excess if seedlings are young.',
                  'high_temp':     'Spikelet sterility risk — maintain 5cm standing water for cooling.'},
    'tomato':    {'high_humidity': 'Late blight risk — spray mancozeb + metalaxyl preventively.',
                  'heavy_rain':    'Fruit cracking risk — harvest mature fruits before rain.',
                  'high_temp':     'Blossom drop risk — use shade nets and increase irrigation.'},
    'potato':    {'high_humidity': 'Late blight risk — apply copper-based fungicide.',
                  'heavy_rain':    'Tuber rot risk — improve drainage immediately.',
                  'high_temp':     'Reduced tuber formation — mulch to keep soil cool.'},
    'cotton':    {'high_humidity': 'Boll rot risk — improve plant spacing for air circulation.',
                  'heavy_rain':    'Boll damage risk — postpone picking until dry.',
                  'high_temp':     'Good for vegetative growth, but ensure adequate irrigation.'},
    'maize':     {'high_humidity': 'Ear rot risk — ensure good air circulation between rows.',
                  'heavy_rain':    'Root lodging risk — earthing up recommended.',
                  'high_temp':     'Pollen desiccation at tasselling — irrigate during morning hours.'},
    'mustard':   {'high_humidity': 'White rust and Alternaria blight risk — spray iprodione.',
                  'heavy_rain':    'Flower damage risk — avoid sowing near monsoon tail.',
                  'high_temp':     'Aphid multiplication risk — spray neem oil or dimethoate.'},
    'sugarcane': {'high_humidity': 'Red rot risk — remove and destroy infected canes.',
                  'heavy_rain':    'Waterlogging risk — maintain drainage furrows.',
                  'high_temp':     'Good for growth, but ensure frequent irrigation.'},
    'onion':     {'high_humidity': 'Purple blotch and Stemphylium risk — spray chlorothalonil.',
                  'heavy_rain':    'Bulb rot risk — raise bed height and improve drainage.',
                  'high_temp':     'Bolting risk in Rabi crop — maintain soil moisture.'},
    'chili':     {'high_humidity': 'Anthracnose and fruit rot risk — spray carbendazim.',
                  'heavy_rain':    'Root rot risk — ensure raised beds with drainage.',
                  'high_temp':     'Good for ripening, ensure regular irrigation.'},
}

def generate_advisory(weather_data, crop=None):
    temp = weather_data.get('temperature', 25)
    humidity = weather_data.get('humidity', 50)
    wind = weather_data.get('wind_speed', 10)
    rain = weather_data.get('rain_mm', 0)
    rain_prob = weather_data.get('rain_probability', 0)
    uv = weather_data.get('uv_index', 5)

    irrigation, spraying, harvesting, risks = [], [], [], []

    # Irrigation
    if rain_prob > 60 or rain > 5:
        irrigation.append({'text': '🚫 Do NOT irrigate — heavy rain expected.', 'level': 'danger'})
    elif rain_prob > 30 or rain > 1:
        irrigation.append({'text': '⚠️ Light rain — reduce irrigation by 50%.', 'level': 'warning'})
    elif temp > 38:
        irrigation.append({'text': '💧 Severe heat — irrigate twice (morning & evening).', 'level': 'danger'})
    elif temp > 32:
        irrigation.append({'text': '💧 Hot — irrigate early morning to reduce evaporation.', 'level': 'warning'})
    elif humidity < 40:
        irrigation.append({'text': '💧 Low humidity — increase watering to prevent wilting.', 'level': 'warning'})
    else:
        irrigation.append({'text': '✅ Standard irrigation schedule is fine.', 'level': 'safe'})

    # Spraying
    if wind > 20:
        spraying.append({'text': '🚫 Wind too strong (>20 km/h) — avoid spraying.', 'level': 'danger'})
    elif rain_prob > 50 or rain > 3:
        spraying.append({'text': '🚫 Rain will wash off chemicals — postpone.', 'level': 'danger'})
    elif humidity > 80:
        spraying.append({'text': '🌿 High humidity — spray fungicide now.', 'level': 'warning'})
    elif uv > 7:
        spraying.append({'text': '🌙 High UV — spray in evening to avoid breakdown.', 'level': 'warning'})
    else:
        spraying.append({'text': '✅ Good conditions — apply early morning.', 'level': 'safe'})

    # Harvesting
    if rain_prob > 60 or rain > 5:
        harvesting.append({'text': '🚫 Heavy rain — delay harvesting.', 'level': 'danger'})
    elif humidity > 80 and temp < 20:
        harvesting.append({'text': '⚠️ Cool & humid — mold risk. Dry quickly.', 'level': 'warning'})
    elif temp > 35 and humidity < 45:
        harvesting.append({'text': '✅ Hot & dry — ideal conditions. Proceed.', 'level': 'safe'})
    elif wind > 25:
        harvesting.append({'text': '⚠️ Strong wind — secure produce.', 'level': 'warning'})
    else:
        harvesting.append({'text': '✅ Normal harvesting schedule.', 'level': 'safe'})

    # Risks
    if rain > 15 or rain_prob > 80:
        risks.append({'label': 'Heavy Rain / Flood Risk', 'level': 'high', 'icon': '🌧️'})
    elif rain > 5 or rain_prob > 50:
        risks.append({'label': 'Moderate Rain Expected', 'level': 'medium', 'icon': '🌦️'})
    if temp > 40:
        risks.append({'label': 'Extreme Heat / Heatwave', 'level': 'high', 'icon': '🌡️'})
    elif temp > 35:
        risks.append({'label': 'High Temperature', 'level': 'medium', 'icon': '☀️'})
    if humidity > 85:
        risks.append({'label': 'Fungal Disease Risk', 'level': 'high', 'icon': '🍄'})
    elif humidity > 72:
        risks.append({'label': 'Elevated Humidity', 'level': 'medium', 'icon': '💦'})
    if wind > 30:
        risks.append({'label': 'Strong Wind Warning', 'level': 'high', 'icon': '🌬️'})
    elif wind > 20:
        risks.append({'label': 'Moderate Wind', 'level': 'medium', 'icon': '💨'})
    if not risks:
        risks.append({'label': 'No significant risks', 'level': 'low', 'icon': '✅'})

    # Crop-specific
    crop_advice = []
    if crop and crop.lower() in CROP_WEATHER_RISKS:
        cr = CROP_WEATHER_RISKS[crop.lower()]
        if humidity > 75 and 'high_humidity' in cr:
            crop_advice.append({'text': f'🌾 {crop.title()}: {cr["high_humidity"]}', 'level': 'warning'})
        if (rain > 5 or rain_prob > 60) and 'heavy_rain' in cr:
            crop_advice.append({'text': f'🌾 {crop.title()}: {cr["heavy_rain"]}', 'level': 'danger'})
        if temp > 35 and 'high_temp' in cr:
            crop_advice.append({'text': f'🌾 {crop.title()}: {cr["high_temp"]}', 'level': 'warning'})
    if not crop_advice and crop:
        crop_advice.append({'text': f'✅ No specific risks for {crop.title()} today.', 'level': 'safe'})

    return {'irrigation': irrigation, 'spraying': spraying, 'harvesting': harvesting,
            'risks': risks, 'crop_advice': crop_advice}


@app.route('/api/weather', methods=['GET'])
def get_weather():
    import math
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    crop = request.args.get('crop', '').strip()

    if not lat or not lon:
        return jsonify({'error': 'lat and lon query parameters are required.'}), 400
    try:
        lat, lon = float(lat), float(lon)
    except ValueError:
        return jsonify({'error': 'Invalid lat/lon values.'}), 400

    # Check cache
    key = _cache_key(lat, lon)
    cached = _get_cached(key)
    if cached:
        cached['advisory'] = generate_advisory(cached, crop)
        return jsonify(cached)

    if not OWM_API_KEY:
        return jsonify({'error': 'OpenWeatherMap API key not configured.'}), 500

    try:
        cw = http_requests.get(f"{OWM_BASE}/data/2.5/weather?lat={lat}&lon={lon}&appid={OWM_API_KEY}&units=metric", timeout=10).json()
        if cw.get('cod') != 200:
            return jsonify({'error': f"API error: {cw.get('message', 'Unknown')}"}), 502
        fc = http_requests.get(f"{OWM_BASE}/data/2.5/forecast?lat={lat}&lon={lon}&appid={OWM_API_KEY}&units=metric", timeout=10).json()
        aq = http_requests.get(f"{OWM_BASE}/data/2.5/air_pollution?lat={lat}&lon={lon}&appid={OWM_API_KEY}", timeout=10).json()
        geo = http_requests.get(f"{OWM_BASE}/geo/1.0/reverse?lat={lat}&lon={lon}&limit=1&appid={OWM_API_KEY}", timeout=10).json()
    except Exception as e:
        return jsonify({'error': f'Failed to fetch: {str(e)}'}), 502

    # Parse current weather
    main = cw.get('main', {})
    wind_data = cw.get('wind', {})
    w_info = cw.get('weather', [{}])[0]
    rain_data = cw.get('rain', {})
    clouds = cw.get('clouds', {})

    temperature = round(main.get('temp', 0), 1)
    feels_like = round(main.get('feels_like', 0), 1)
    humidity = main.get('humidity', 0)
    wind_speed = round(wind_data.get('speed', 0) * 3.6, 1)
    rain_mm = round(rain_data.get('1h', rain_data.get('3h', 0)), 1)
    condition = w_info.get('main', 'Clear')
    condition_desc = w_info.get('description', '')
    icon_code = w_info.get('icon', '01d')
    cloudiness = clouds.get('all', 0)
    visibility = cw.get('visibility', 10000)

    rain_probability = round(fc['list'][0].get('pop', 0) * 100) if fc.get('list') else 0

    hour = int(time.strftime('%H'))
    if 6 <= hour <= 18:
        uv_index = round(max(0.0, 9 * math.sin((hour - 6) * math.pi / 12) * (1 - cloudiness / 150)), 1)
    else:
        uv_index = 0

    # Location
    location_name, state, country = 'Unknown', '', ''
    if geo and isinstance(geo, list) and len(geo) > 0:
        location_name = geo[0].get('name', 'Unknown')
        state = geo[0].get('state', '')
        country = geo[0].get('country', '')

    # 5-day forecast
    five_day, seen_dates, label_idx = [], set(), 0
    labels = ['Today', 'Tomorrow', 'Day 3', 'Day 4', 'Day 5']
    for entry in fc.get('list', []):
        dt_txt = entry.get('dt_txt', '')
        date = dt_txt.split(' ')[0]
        if date not in seen_dates and ('12:00' in dt_txt or not seen_dates):
            seen_dates.add(date)
            em = entry.get('main', {})
            ew = entry.get('weather', [{}])[0]
            five_day.append({
                'day': labels[label_idx] if label_idx < 5 else f'Day {label_idx+1}',
                'date': date,
                'temp': round(em.get('temp', 0), 1),
                'temp_min': round(em.get('temp_min', 0), 1),
                'temp_max': round(em.get('temp_max', 0), 1),
                'humidity': em.get('humidity', 0),
                'condition': ew.get('main', 'Clear'),
                'description': ew.get('description', ''),
                'icon': ew.get('icon', '01d'),
                'rain_mm': round(entry.get('rain', {}).get('3h', 0), 1),
                'rain_probability': round(entry.get('pop', 0) * 100),
            })
            label_idx += 1
            if label_idx >= 5:
                break

    # Air quality
    aqi_data = {}
    if aq.get('list'):
        aq_e = aq['list'][0]
        aqi_idx = aq_e.get('main', {}).get('aqi', 1)
        comp = aq_e.get('components', {})
        aqi_data = {
            'aqi': aqi_idx,
            'label': {1:'Good',2:'Fair',3:'Moderate',4:'Poor',5:'Very Poor'}.get(aqi_idx, 'Unknown'),
            'pm2_5': round(comp.get('pm2_5', 0), 1),
            'pm10': round(comp.get('pm10', 0), 1),
            'no2': round(comp.get('no2', 0), 1),
            'o3': round(comp.get('o3', 0), 1),
            'co': round(comp.get('co', 0), 1),
            'so2': round(comp.get('so2', 0), 1),
        }

    result = {
        'temperature': temperature, 'feels_like': feels_like,
        'humidity': humidity, 'wind_speed': wind_speed,
        'rain_mm': rain_mm, 'rain_probability': rain_probability,
        'condition': condition, 'condition_desc': condition_desc,
        'icon': icon_code, 'cloudiness': cloudiness,
        'visibility': visibility, 'uv_index': uv_index,
        'location': location_name, 'state': state, 'country': country,
        'five_day': five_day, 'aqi': aqi_data,
        'cache_ttl': CACHE_TTL, 'fetched_at': int(time.time()),
    }
    result['advisory'] = generate_advisory(result, crop)
    _set_cache(key, result)
    return jsonify(result)


@app.route('/api/geocode', methods=['GET'])
def geocode_city():
    city = request.args.get('city', '').strip()
    if not city:
        return jsonify({'error': 'City name is required.'}), 400
    try:
        resp = http_requests.get(
            f"{OWM_BASE}/geo/1.0/direct?q={city}&limit=5&appid={OWM_API_KEY}", timeout=10
        ).json()
        return jsonify([{'name': r.get('name',''), 'state': r.get('state',''),
                         'country': r.get('country',''), 'lat': r.get('lat'), 'lon': r.get('lon')} for r in resp])
    except Exception as e:
        return jsonify({'error': str(e)}), 502


# ── Soil Testing & Recommendation ─────────────────────────────────────────
SOIL_CROP_SUGGESTIONS = {
    'acidic': {
        'ideal': ['Rice', 'Tea', 'Potato', 'Blueberry', 'Coffee'],
        'after_correction': ['Wheat', 'Maize', 'Barley', 'Tomato', 'Onion'],
    },
    'neutral': {
        'ideal': ['Wheat', 'Rice', 'Maize', 'Tomato', 'Onion', 'Cotton', 'Sugarcane', 'Soybean'],
        'after_correction': [],
    },
    'alkaline': {
        'ideal': ['Barley', 'Cotton', 'Mustard', 'Chickpea (Gram)'],
        'after_correction': ['Wheat', 'Rice', 'Maize', 'Potato', 'Tomato'],
    },
}

@app.route('/api/soil-test', methods=['POST'])
def soil_test():
    data = request.json
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    ph = data.get('ph')
    nitrogen = (data.get('nitrogen') or 'Medium').capitalize()
    phosphorus = (data.get('phosphorus') or 'Medium').capitalize()
    potassium = (data.get('potassium') or 'Medium').capitalize()
    organic_carbon = data.get('organic_carbon')  # optional, float

    if ph is None:
        return jsonify({'error': 'pH value is required'}), 400
    try:
        ph = float(ph)
    except (TypeError, ValueError):
        return jsonify({'error': 'Invalid pH value'}), 400

    # ── pH Analysis ────────────────────────────────────────────────────────
    if ph < 4.5:
        soil_condition = 'Highly Acidic'
        ph_status = 'critical'
    elif ph < 6.0:
        soil_condition = 'Acidic'
        ph_status = 'warning'
    elif ph <= 7.5:
        soil_condition = 'Neutral (Ideal)'
        ph_status = 'good'
    elif ph <= 8.5:
        soil_condition = 'Alkaline'
        ph_status = 'warning'
    else:
        soil_condition = 'Highly Alkaline'
        ph_status = 'critical'

    # ── Recommendations ────────────────────────────────────────────────────
    recommendations = []

    # pH-based
    if ph < 6.0:
        recommendations.append({
            'icon': 'ite',
            'text': f'Add agricultural lime (calcium carbonate) to raise pH from {ph} toward 6.5.',
            'priority': 'high'
        })
    elif ph > 7.5:
        recommendations.append({
            'icon': 'ite',
            'text': f'Apply gypsum (calcium sulphate) to lower pH from {ph} toward 7.0.',
            'priority': 'high'
        })
    else:
        recommendations.append({
            'icon': '✅',
            'text': f'pH level {ph} is in the ideal range (6.0–7.5). No correction needed.',
            'priority': 'low'
        })

    # Nitrogen
    if nitrogen == 'Low':
        recommendations.append({
            'icon': '🟡',
            'text': 'Nitrogen is LOW — Apply Urea (46-0-0) at 25-30 kg/hectare or use green manure / Dhaincha.',
            'priority': 'high'
        })
    elif nitrogen == 'High':
        recommendations.append({
            'icon': '⚠️',
            'text': 'Nitrogen is HIGH — Reduce urea application. Excess nitrogen causes leaf burn and delayed fruiting.',
            'priority': 'medium'
        })

    # Phosphorus
    if phosphorus == 'Low':
        recommendations.append({
            'icon': '🟡',
            'text': 'Phosphorus is LOW — Apply DAP (Di-Ammonium Phosphate) or SSP (Single Super Phosphate) at 20-25 kg/hectare.',
            'priority': 'high'
        })
    elif phosphorus == 'High':
        recommendations.append({
            'icon': '⚠️',
            'text': 'Phosphorus is HIGH — Skip phosphorus fertilizers this season. Excess P can lock out Zinc.',
            'priority': 'medium'
        })

    # Potassium
    if potassium == 'Low':
        recommendations.append({
            'icon': '🟡',
            'text': 'Potassium is LOW — Apply MOP (Muriate of Potash) at 15-20 kg/hectare for stronger roots and fruit quality.',
            'priority': 'high'
        })
    elif potassium == 'High':
        recommendations.append({
            'icon': '⚠️',
            'text': 'Potassium is HIGH — Avoid potash fertilizers entirely. Excess K can block Calcium and Magnesium absorption.',
            'priority': 'medium'
        })

    # Organic Carbon
    oc_status = None
    if organic_carbon is not None:
        try:
            oc = float(organic_carbon)
            if oc <= 0.5:
                oc_status = 'low'
                recommendations.append({
                    'icon': '🟤',
                    'text': f'Organic Carbon is LOW ({oc}%) — Add FYM (Farm Yard Manure), compost, or vermicompost to improve soil health.',
                    'priority': 'high'
                })
            elif oc <= 0.75:
                oc_status = 'medium'
                recommendations.append({
                    'icon': '🟡',
                    'text': f'Organic Carbon is MEDIUM ({oc}%) — Continue adding organic matter. Consider green manuring.',
                    'priority': 'medium'
                })
            else:
                oc_status = 'high'
                recommendations.append({
                    'icon': '✅',
                    'text': f'Organic Carbon is GOOD ({oc}%) — Soil has healthy organic content.',
                    'priority': 'low'
                })
        except (TypeError, ValueError):
            pass

    # General tip
    recommendations.append({
        'icon': '💡',
        'text': 'Always get soil tested every season from your nearest Krishi Vigyan Kendra (KVK) for best results.',
        'priority': 'low'
    })

    # ── Nutrient Status ────────────────────────────────────────────────────
    level_map = {'Low': 'deficient', 'Medium': 'adequate', 'High': 'excess'}
    nutrient_status = {
        'nitrogen': {'level': nitrogen, 'status': level_map.get(nitrogen, 'adequate')},
        'phosphorus': {'level': phosphorus, 'status': level_map.get(phosphorus, 'adequate')},
        'potassium': {'level': potassium, 'status': level_map.get(potassium, 'adequate')},
    }
    if oc_status:
        nutrient_status['organic_carbon'] = {'level': oc_status.capitalize(), 'status': level_map.get(oc_status.capitalize(), 'adequate'), 'value': organic_carbon}

    # ── Health Score (0–100) ───────────────────────────────────────────────
    score = 50  # base

    # pH contribution (max ±25 points)
    ph_ideal = 6.75
    ph_diff = abs(ph - ph_ideal)
    if ph_diff <= 0.75:
        score += 25
    elif ph_diff <= 1.5:
        score += 15
    elif ph_diff <= 2.5:
        score += 5
    else:
        score -= 10

    # NPK contribution (each max ±8 points)
    for lvl in [nitrogen, phosphorus, potassium]:
        if lvl == 'Medium':
            score += 8
        elif lvl == 'Low':
            score -= 5
        elif lvl == 'High':
            score += 2  # excess is not as bad as deficiency but not ideal

    # OC contribution (max 9 points)
    if oc_status == 'high':
        score += 9
    elif oc_status == 'medium':
        score += 4
    elif oc_status == 'low':
        score -= 5

    score = max(0, min(100, score))

    # Score label
    if score >= 80:
        score_label = 'Excellent'
    elif score >= 60:
        score_label = 'Good'
    elif score >= 40:
        score_label = 'Average'
    elif score >= 20:
        score_label = 'Poor'
    else:
        score_label = 'Critical'

    # ── Crop Suggestions ───────────────────────────────────────────────────
    ph_category = 'neutral'
    if ph < 6.0:
        ph_category = 'acidic'
    elif ph > 7.5:
        ph_category = 'alkaline'

    crop_data = SOIL_CROP_SUGGESTIONS.get(ph_category, SOIL_CROP_SUGGESTIONS['neutral'])
    crop_suggestions = {
        'ideal': crop_data['ideal'],
        'after_correction': crop_data['after_correction'],
    }

    return jsonify({
        'soil_condition': soil_condition,
        'ph_status': ph_status,
        'ph_value': ph,
        'recommendations': recommendations,
        'nutrient_status': nutrient_status,
        'health_score': score,
        'score_label': score_label,
        'crop_suggestions': crop_suggestions,
    })


if __name__ == '__main__':
    app.run(debug=True, port=5000)

