interface GeminiPart {
  text: string
}

interface GeminiContent {
  parts: GeminiPart[]
  role?: string
}

interface GeminiCandidate {
  content?: {
    parts?: GeminiPart[]
    role?: string
  }
  finishReason?: string
}

interface GeminiResponse {
  candidates?: GeminiCandidate[]
  error?: {
    code: number
    message: string
    status: string
  }
}

export class GeminiClient {
  private apiKey: string
  private model: string

  constructor(
    apiKey: string = process.env.GEMINI_API_KEY || '',
    model: string = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  ) {
    this.apiKey = apiKey
    this.model = model
  }

  get isConfigured(): boolean {
    return !!this.apiKey && this.apiKey.trim().length > 0
  }

  async generate(prompt: string, jsonMode: boolean = false, retryModel?: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY is not configured in .env.local')
    }

    const timeoutMs = Number(process.env.AI_REQUEST_TIMEOUT_MS || 15000)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    const activeModel = retryModel || this.model

    try {
      // Clean model name in case user wrote "models/gemini-..."
      const cleanModel = activeModel.replace(/^models\//, '')
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:generateContent?key=${encodeURIComponent(this.apiKey)}`

      const bodyPayload: any = {
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: jsonMode ? 0.2 : 0.7,
          maxOutputTokens: 2048,
        }
      }

      if (jsonMode) {
        bodyPayload.generationConfig.responseMimeType = 'application/json'
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bodyPayload),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        let errorDetail = response.statusText
        try {
          const errData = await response.json()
          if (errData?.error?.message) {
            errorDetail = errData.error.message
          }
        } catch {
          // ignore parsing error
        }

        // Automatic fallback on 503 (high demand) or 404
        if ((response.status === 503 || response.status === 404) && !retryModel) {
          const fallbackModel = cleanModel === 'gemini-2.5-flash' ? 'gemini-3.5-flash' : 'gemini-2.5-flash'
          console.warn(`Gemini ${cleanModel} returned ${response.status}. Retrying with ${fallbackModel}...`)
          return await this.generate(prompt, jsonMode, fallbackModel)
        }

        throw new Error(`Google Gemini API error (${response.status}): ${errorDetail}`)
      }

      const data: GeminiResponse = await response.json()
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text

      if (!text) {
        throw new Error('No content returned by Google Gemini API')
      }

      return text
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Google Gemini API timed out after ${timeoutMs}ms`)
      }
      throw error
    }
  }

  async generateSummary(personalInfo: any, experiences: any[], existingSummary?: string): Promise<string> {
    let prompt = ''

    const experienceContext = (experiences && experiences.length > 0)
      ? experiences.map((exp: any) => `- ${exp.position || 'Role'} at ${exp.company || 'Company'} (${exp.startDate || ''} - ${exp.isCurrent ? 'Present' : exp.endDate || 'Present'})`).join('\n')
      : 'No prior experience provided.'

    if (existingSummary && existingSummary.trim()) {
      prompt = `You are an expert resume writer and ATS (Applicant Tracking System) optimization specialist.
Rephrase and elevate this professional summary to be compelling, action-driven, and highly ATS-optimized.

Current Summary:
"${existingSummary.trim()}"

Candidate Details:
- Name: ${personalInfo?.firstName || ''} ${personalInfo?.lastName || ''}
- Location: ${personalInfo?.location || 'Not specified'}

Work Experience Context:
${experienceContext}

Instructions:
1. Write 2-3 concise, high-impact sentences.
2. Use active voice and industry-standard keywords.
3. Highlight tangible value proposition and technical/domain expertise.
4. Keep formatting clean and ATS-friendly (no emojis, markdown stars, or special characters).
5. Return ONLY the improved summary paragraph, nothing else.`
    } else {
      prompt = `You are an expert resume writer and ATS optimization specialist.
Generate a compelling 2-3 sentence professional resume summary for the following candidate:

Candidate Details:
- Name: ${personalInfo?.firstName || ''} ${personalInfo?.lastName || ''}
- Location: ${personalInfo?.location || 'Not specified'}

Work Experience Context:
${experienceContext}

Instructions:
1. Write 2-3 concise, professional, keyword-rich sentences.
2. Highlight their core strengths, experience level, and key skills.
3. Ensure high ATS readability (clean text, no special symbols, no markdown formatting).
4. Return ONLY the summary paragraph, nothing else.`
    }

    const response = await this.generate(prompt)
    return response.trim().replace(/^["']|["']$/g, '')
  }

  async improveBulletPoint(
    bulletPoint: string,
    context: string,
    bulletStyle: 'dash' | 'dot' | 'arrow' | 'number' = 'dot'
  ): Promise<string> {
    const bulletChars = {
      dash: '—',
      dot: '•',
      arrow: '→',
      number: '1.'
    }

    const bulletChar = bulletChars[bulletStyle] || '•'

    const prompt = `You are an executive resume coach and ATS optimization expert.
Improve and expand the following resume description into 3 to 5 strong, high-scoring ATS bullet points.

Original Description: "${bulletPoint}"
Context / Role: ${context || 'General'}

Requirements:
1. Start each bullet point with a powerful action verb (e.g., Engineered, Spearheaded, Accelerated, Architected, Streamlined, Orchestrated).
2. Incorporate realistic quantifiable metrics, percentages, dollar amounts, or scale wherever applicable (e.g., "by 35%", "serving 50K+ daily active users", "saving 12 hours/week").
3. Follow the Google X-Y-Z formula: Accomplished [X] as measured by [Y], by doing [Z].
4. Format each bullet point on its own line.
${bulletStyle === 'number'
  ? '5. Number each point sequentially (1. , 2. , 3. , etc.).'
  : `5. Start each line with the exact character "${bulletChar} " (no bolding, no prefixes).`}
6. Return ONLY the bullet points, with no conversational filler, greeting, or extra commentary.`

    const response = await this.generate(prompt)
    return response.trim()
  }

  async tailorResume(resume: any, jobDescription: string): Promise<any> {
    const prompt = `You are a Senior Technical Recruiter and ATS system evaluator.
Analyze this resume against the provided target job description and provide structured ATS optimization suggestions.

Target Job Description:
${jobDescription}

Candidate Resume:
- Name: ${resume?.personalInfo?.firstName || ''} ${resume?.personalInfo?.lastName || ''}
- Experience: ${resume?.experiences?.map((exp: any) => `${exp.position} at ${exp.company}`).join(', ') || 'None'}
- Skills: ${resume?.skills?.map((s: any) => s.name).join(', ') || 'None'}
- Projects: ${resume?.projects?.map((p: any) => p.name).join(', ') || 'None'}

Return a valid JSON object matching this schema EXACTLY:
{
  "missingKeywords": ["keyword1", "keyword2", "keyword3"],
  "summarySuggestions": "Detailed advice on aligning the summary with this job posting",
  "experienceRecommendations": "Detailed recommendations to emphasize achievements relevant to the target role",
  "skillEmphasis": ["critical skill 1", "critical skill 2", "critical skill 3"],
  "atsScore": "82",
  "improvementAreas": ["area 1", "area 2"],
  "industryKeywords": ["industry term 1", "industry term 2"]
}

Important:
- atsScore should be an estimated integer between 40 and 95 (as a string).
- Return ONLY valid JSON.`

    const response = await this.generate(prompt, true)

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      return JSON.parse(response)
    } catch (err) {
      console.error('Failed to parse Gemini JSON response:', response)
      return {
        missingKeywords: ['Relevant Industry Skills', 'Role Keywords'],
        summarySuggestions: response,
        experienceRecommendations: 'Quantify achievements and mirror phrasing from the job description.',
        skillEmphasis: ['Core Skills'],
        atsScore: '75',
        improvementAreas: ['Keyword alignment', 'Metrics inclusion'],
        industryKeywords: []
      }
    }
  }

  async generateATSResume(userData: any, jobDescription?: string): Promise<any> {
    const prompt = `You are an expert ATS Resume Builder.
Generate a complete, ATS-optimized resume profile based on the candidate's data and optional job description.

Candidate Data:
${typeof userData === 'string' ? userData : JSON.stringify(userData, null, 2)}

${jobDescription ? `Target Job Description:\n${jobDescription}` : ''}

Return a valid JSON object matching this schema EXACTLY:
{
  "professionalSummary": "High-impact, 2-3 sentence ATS-friendly summary",
  "workExperience": [
    {
      "company": "Company Name",
      "position": "Job Title",
      "duration": "2022 - Present",
      "bulletPoints": [
        "Action verb + quantifiable achievement + result",
        "Action verb + technical accomplishment + impact"
      ]
    }
  ],
  "skills": {
    "technical": ["Skill A", "Skill B", "Skill C"],
    "soft": ["Communication", "Leadership", "Problem Solving"],
    "certifications": ["Cert A", "Cert B"]
  },
  "education": "Degree in Major - University Name (Year)",
  "projects": "Project Name: Key achievement and technologies used",
  "atsScore": "88",
  "keywords": ["Keyword1", "Keyword2", "Keyword3"],
  "recommendations": "Actionable tips to maximize interview conversion"
}

Important: Return ONLY valid JSON.`

    const response = await this.generate(prompt, true)

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      return JSON.parse(response)
    } catch (err) {
      console.error('Failed to parse Gemini ATS resume JSON:', response)
      return {
        professionalSummary: response,
        workExperience: [],
        skills: { technical: [], soft: [], certifications: [] },
        education: '',
        projects: '',
        atsScore: '78',
        keywords: ['ATS Optimized'],
        recommendations: 'Review and refine generated sections according to your exact career history.'
      }
    }
  }
}

export const geminiClient = new GeminiClient()

