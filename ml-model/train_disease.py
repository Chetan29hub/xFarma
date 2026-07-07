import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Conv2D, MaxPooling2D, Flatten, Dense, Dropout

# For demonstration, we will create a VERY simple CNN and train it on dummy data
# This allows the API to load an actual .h5 file and run inference without a 1GB dataset

def create_dummy_model():
    model = Sequential([
        Conv2D(16, (3, 3), activation='relu', input_shape=(150, 150, 3)),
        MaxPooling2D(2, 2),
        Flatten(),
        Dense(32, activation='relu'),
        Dense(4, activation='softmax') # 4 classes: Healthy, Apple Scab, Potato Early Blight, Tomato Late Blight
    ])
    model.compile(optimizer='adam', loss='sparse_categorical_crossentropy', metrics=['accuracy'])
    return model

def train_and_save():
    print("Creating dummy data for disease model...")
    # 20 random images
    X_train = np.random.rand(20, 150, 150, 3).astype('float32')
    y_train = np.random.randint(0, 4, 20)
    
    model = create_dummy_model()
    print("Training model...")
    model.fit(X_train, y_train, epochs=2, batch_size=4, verbose=1)
    
    os.makedirs('models', exist_ok=True)
    model.save('models/disease_model.h5')
    print("Model saved to models/disease_model.h5")

if __name__ == '__main__':
    train_and_save()
