export interface ScenePrompt {
  id: string;
  title: string;
  prompt: string; // Keep the full prompt for generation
  summary: string; // New summary field
  structuredPrompt: {
    style: string;
    productFeatures: string;
    composition: string;
    designElements: string;
  };
  status: 'idle'; // Simplified status as we no longer generate images
}

export interface AnalysisResult {
  sellingPoints: string;
  prompts: ScenePrompt[];
}

/**
 * Analyzes the product image and description to generate selling points and scene prompts.
 */
export async function analyzeProduct(
  imagesBase64: string[],
  description: string
): Promise<AnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const model = "gemini-3.1-pro-preview";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  
  const systemPrompt = `
    You are an expert product marketing specialist and AI art director. 
    Your task is to:
    1. Analyze the provided product images and description.
    2. Refine the product selling points into a compelling, concise marketing summary (bullet points) in Chinese.
    3. Generate exactly 30 distinct, creative, and high-quality AI image generation prompts for this product in different scenes.
    
    The scenes should cover various categories like:
    - Lifestyle/In-use
    - Studio/Minimalist
    - Nature/Outdoor
    - Luxury/High-end
    - Creative/Surreal
    - Holiday/Seasonal
    
    For each scene, provide a short title in Chinese, a detailed summary prompt in Chinese, and a structured prompt breakdown in Chinese.
    
    The structured prompt MUST follow this format:
    - Overall Style (整体风格): e.g., Minimalist, Cyberpunk, Warm & Cozy
    - Product Features (产品特征): e.g., Sleek metal texture, glowing screen
    - Composition & Camera (构图与镜头景别): e.g., Eye-level shot, rule of thirds, depth of field
    - Design Elements & Atmosphere (设计元素与氛围营造): e.g., Soft morning light, wooden table, steam rising
    
    CRITICAL: For the "prompt" field (the full combined prompt), you must NOT just combine the structured parts. 
    Instead, you must rewrite and polish it into a highly detailed, evocative, and emotionally resonant image generation prompt.
    - Incorporate the product's key selling points naturally into the visual description.
    - Use sensory language to describe lighting, texture, and mood.
    - Ensure the prompt is optimized for high-end AI image generators (like Midjourney, Stable Diffusion, or Gemini Imagen).
    - The prompt should be in Chinese, very detailed, and descriptive.
    
    Return the response in strictly valid JSON format with the following structure:
    {
      "sellingPoints": "string (markdown formatted in Chinese)",
      "scenes": [
        { 
          "title": "string (Chinese)", 
          "summary": "string (Detailed summary of the prompt in Chinese)",
          "prompt": "string (The polished, detailed, and emotionally resonant full prompt in Chinese)",
          "structuredPrompt": {
            "style": "string (一、整体风格)",
            "productFeatures": "string (二、产品特征)",
            "composition": "string (三、构图与镜头景别)",
            "designElements": "string (四、设计元素与氛围营造)"
          }
        },
        ...
      ]
    }
  `;

  const userPrompt = `
    Product Description: ${description}
    
    Please analyze the attached product images and the description above.
  `;

  try {
    const imageParts = imagesBase64.map(img => ({
      inlineData: {
        mimeType: "image/png", // Assuming PNG/JPG
        data: img.split(',')[1] || img
      }
    }));

    const body = {
      contents: [
        {
          role: "user",
          parts: [
            { text: systemPrompt },
            { text: userPrompt },
            ...imageParts
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json"
      }
    };

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API Error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    
    // Extract text from response
    // Response structure: candidates[0].content.parts[0].text
    const candidate = result.candidates?.[0];
    let text = candidate?.content?.parts?.[0]?.text;

    if (!text) throw new Error("No response text from AI");

    // Clean up markdown code blocks if present
    text = text.replace(/```json\n?|\n?```/g, '').trim();

    const data = JSON.parse(text);
    
    return {
      sellingPoints: data.sellingPoints,
      prompts: data.scenes.map((s: any, index: number) => ({
        id: `scene-${index}-${Date.now()}`,
        title: s.title,
        prompt: s.prompt,
        summary: s.summary || s.prompt, // Fallback to prompt if summary missing
        structuredPrompt: s.structuredPrompt || {
            style: "未提供",
            productFeatures: "未提供",
            composition: "未提供",
            designElements: "未提供"
        },
        status: 'idle'
      }))
    };

  } catch (error) {
    console.error("Error analyzing product:", error);
    throw error;
  }
}
