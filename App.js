import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, ActivityIndicator, TouchableOpacity, ScrollView, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export default function App() {
  const [clothingImage, setClothingImage] = useState(null);
  // NEW: We need to store the raw data of the image to send to Google
  const [base64Image, setBase64Image] = useState(null); 
  const [bodyType, setBodyType] = useState('Athletic'); 
  const [isGenerating, setIsGenerating] = useState(false);
  const [finalImage, setFinalImage] = useState(null);

  const bodyTypeOptions = ['Slim', 'Athletic', 'Broad', 'Plus Size'];

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5, // Keep it light so it uploads fast
      base64: true, // 🔥 CRITICAL: Google's API requires base64 format!
    });

    if (!result.canceled) {
      setClothingImage(result.assets[0].uri);
      setBase64Image(result.assets[0].base64);
      setFinalImage(null); 
    }
  };

  const tryOnClothes = async () => {
    setIsGenerating(true);
    setFinalImage(null); 
    
    // Grabbing your actual API key
    const apiKey = process.env.EXPO_PUBLIC_IMAGE_API_KEY;

    if (!apiKey) {
      Alert.alert("Error", "API Key is missing! Check your .env file.");
      setIsGenerating(false);
      return;
    }

    const aiPrompt = `Take the clothing item in the provided image. Generate a highly realistic, full-body studio photograph of a person with a ${bodyType.toLowerCase()} body build wearing exactly this clothing. It should fit naturally on the person. Clean white background.`;

    // The official Gemini Image model endpoint
    const endpointUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image-preview:generateContent`;

    try {
      const response = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: aiPrompt },
              { 
                inlineData: { 
                  mimeType: "image/jpeg", 
                  data: base64Image 
                } 
              }
            ]
          }]
        }),
      });

      const data = await response.json();

      // Look inside Google's response to find the generated image data
      if (data.candidates && data.candidates[0].content.parts[0].inlineData) {
        const returnedBase64 = data.candidates[0].content.parts[0].inlineData.data;
        // Format it so React Native can display it
        setFinalImage(`data:image/jpeg;base64,${returnedBase64}`);
      } else {
        console.error("API Error:", data);
        Alert.alert("Generation Failed", "The AI couldn't process the image or blocked it for safety reasons.");
      }

      setIsGenerating(false);

    } catch (error) {
      console.error("Error generating image:", error);
      setIsGenerating(false);
      Alert.alert("Error", "Could not connect to the API.");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>AI Fitting Room</Text>

      {/* Body Type Selector */}
      <View style={styles.selectorContainer}>
        <Text style={styles.subText}>Select Your Body Type:</Text>
        <View style={styles.optionsRow}>
          {bodyTypeOptions.map((option) => (
            <TouchableOpacity 
              key={option}
              style={[
                styles.typeCard, 
                bodyType === option && styles.activeTypeCard
              ]}
              onPress={() => setBodyType(option)}
            >
              <Text style={[
                styles.typeText,
                bodyType === option && styles.activeTypeText
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Image Scanner */}
      <View style={styles.scanSection}>
        <TouchableOpacity style={styles.scanButton} onPress={pickImage}>
          <Text style={styles.scanButtonText}>📸 Scan Clothes</Text>
        </TouchableOpacity>
        
        {clothingImage && <Image source={{ uri: clothingImage }} style={styles.image} />}
      </View>

      {/* The Magic Button */}
      {clothingImage && !isGenerating && !finalImage && (
        <View style={styles.actionSection}>
          <TouchableOpacity style={styles.magicButton} onPress={tryOnClothes}>
            <Text style={styles.magicButtonText}>✨ Try It On!</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading State */}
      {isGenerating && (
        <View style={styles.actionSection}>
          <ActivityIndicator size="large" color="#8A2BE2" />
          <Text style={styles.loadingText}>Sending to Google API...</Text>
        </View>
      )}

      {/* The Final Result Image */}
      {finalImage && (
        <View style={styles.resultSection}>
          <Text style={styles.successText}>✨ Your Custom Fit ✨</Text>
          <Image source={{ uri: finalImage }} style={styles.resultImage} />
          
          <TouchableOpacity style={styles.resetButton} onPress={() => setFinalImage(null)}>
            <Text style={styles.resetButtonText}>Try Another Fit</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111',
    marginBottom: 30,
  },
  selectorContainer: {
    width: '100%',
    marginBottom: 20,
  },
  subText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#444',
    marginBottom: 10,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  typeCard: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#EEE',
    borderWidth: 1,
    borderColor: '#CCC',
  },
  activeTypeCard: {
    backgroundColor: '#8A2BE2', 
    borderColor: '#8A2BE2',
  },
  typeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  activeTypeText: {
    color: '#FFF',
  },
  scanSection: {
    alignItems: 'center',
    width: '100%',
    marginTop: 10,
  },
  scanButton: {
    backgroundColor: '#111',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    width: '100%',
    alignItems: 'center',
  },
  scanButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  image: {
    width: 250,
    height: 250,
    marginTop: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  actionSection: {
    marginTop: 30,
    width: '100%',
    alignItems: 'center',
  },
  magicButton: {
    backgroundColor: '#8A2BE2',
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 30,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#8A2BE2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  magicButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingText: {
    marginTop: 15,
    color: '#8A2BE2',
    fontWeight: '600',
    fontSize: 16,
  },
  resultSection: {
    marginTop: 30,
    alignItems: 'center',
    width: '100%',
    padding: 20,
    backgroundColor: '#FFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  successText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#8A2BE2',
    marginBottom: 15,
  },
  resultImage: {
    width: 300,
    height: 400,
    borderRadius: 15,
  },
  resetButton: {
    marginTop: 20,
    padding: 15,
  },
  resetButtonText: {
    color: '#555',
    fontWeight: '600',
    fontSize: 16,
    textDecorationLine: 'underline',
  }
});