import os
import pandas as pd
import numpy as np
import joblib
from sklearn.linear_model import LinearRegression

def train_and_save():
    print("Generating mock market price dataset...")
    # Mock data: Crop, Location Code, Current Price
    np.random.seed(42)
    n_samples = 100
    
    data = {
        'crop_code': np.random.randint(0, 5, n_samples),
        'location_code': np.random.randint(0, 3, n_samples),
        'feature_trend': np.random.rand(n_samples) * 10
    }
    
    # Base price + variations
    y = 100 + (data['crop_code'] * 50) + (data['location_code'] * 20) + (data['feature_trend'] * 10) + np.random.randn(n_samples)*5
    
    df_X = pd.DataFrame(data)
    
    model = LinearRegression()
    print("Training price prediction model...")
    model.fit(df_X, y)
    
    os.makedirs('models', exist_ok=True)
    joblib.dump(model, 'models/price_model.pkl')
    print("Model saved to models/price_model.pkl")

if __name__ == '__main__':
    train_and_save()
