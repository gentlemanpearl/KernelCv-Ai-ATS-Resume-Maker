import OpenAI from 'openai'

export class OpenAIClient {
  private client: OpenAI | null = null

  private getClient(): OpenAI {
    if (!this.client) {
      if (!process.env.OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY is not configured in .env.local')
      }
      this.client = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
        timeout: Number(process.env.AI_REQUEST_TIMEOUT_MS || 15000),
        maxRetries: 1,
      })
    }
    return this.client
  }

  get isConfigured(): boolean {
    return !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0
  }

  async generate(prompt: string, model: string = 'gpt-3.5-turbo', jsonMode: boolean = false): Promise<string> {
    try {
      const openai = this.getClient()
      const response = await openai.chat.completions.create({
        model,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 1500,
        temperature: jsonMode ? 0.2 : 0.7,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      })

      return response.choices[0]?.message?.content || 'No response generated'
    } catch (error) {
      console.error('OpenAI API error:', error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Failed to generate response using OpenAI')
    }
  }

  async generateSummary(personalInfo: any, experiences: any[], existingSummary?: string): Promise<string> {
    let prompt = ''
    const experienceContext = (experiences && experiences.length > 0)
      ? experiences.map((exp: any) => `- ${exp.position || 'Role'} at ${exp.company || 'Company'} (${exp.startDate || ''} - ${exp.isCurrent ? 'Present' : exp.endDate || 'Present'})`).join('\n')
      : 'No prior experience provided.'

    if (existingSummary && existingSummary.trim()) {
      prompt = `You are an expert resume writer and ATS optimization specialist.
Rephrase and elevate this professional summary to be more ATS-friendly and impactful:

Current Summary:
"${existingSummary.trim()}"

Candidate Details:
- Name: ${personalInfo?.firstName || ''} ${personalInfo?.lastName || ''}
- Location: ${personalInfo?.location || 'Not specified'}

Work Experience Context:
${experienceContext}

Please rewrite this summary to:
1. Use industry-standard keywords and active voice
2. Highlight quantifiable achievements and results
3. Be ATS-friendly (no special characters, clear formatting)
4. Keep it 2-3 sentences, professional and keyword-rich

Return only the improved summary, no additional text.`
    } else {
      prompt = `Generate an ATS-optimized professional summary for a resume based on the following candidate information:

Candidate Details:
- Name: ${personalInfo?.firstName || ''} ${personalInfo?.lastName || ''}
- Location: ${personalInfo?.location || 'Not specified'}

Work Experience:
${experienceContext}

Please write a compelling 2-3 sentence professional summary that is ATS-friendly, keyword-rich, and highlights value proposition.
Return only the summary, no additional text.`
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
Improve this resume description into 3 to 5 clear, high-impact bullet points:

Original description: "${bulletPoint}"
Context: ${context || 'General'}

Requirements:
1. Start each bullet with a strong action verb (Developed, Engineered, Spearheaded, Implemented, Led).
2. Include quantifiable metrics, percentages, or scale where possible.
3. Be ATS-friendly.
${bulletStyle === 'number'
  ? '4. Format as numbered bullets (1. , 2. , 3. ).'
  : `4. Start each line with the "${bulletChar} " character.`}
5. Return ONLY the bullet points, one per line, with no extra text.`

    const response = await this.generate(prompt)
    return response.trim()
  }

  async tailorResume(resume: any, jobDescription: string): Promise<any> {
    const prompt = `Analyze this resume against the job description and provide ATS-optimization suggestions.

Target Job Description:
${jobDescription}

Resume Summary:
- Name: ${resume?.personalInfo?.firstName || ''} ${resume?.personalInfo?.lastName || ''}
- Experience: ${resume?.experiences?.map((exp: any) => `${exp.position} at ${exp.company}`).join(', ') || 'None'}
- Skills: ${resume?.skills?.map((s: any) => s.name).join(', ') || 'None'}

Return a JSON object with this exact structure:
{
  "missingKeywords": ["keyword1", "keyword2"],
  "summarySuggestions": "detailed suggestions",
  "experienceRecommendations": "detailed recommendations",
  "skillEmphasis": ["skill1", "skill2"],
  "atsScore": "82",
  "improvementAreas": ["area1", "area2"],
  "industryKeywords": ["keyword1", "keyword2"]
}`

    const response = await this.generate(prompt, 'gpt-3.5-turbo', true)
    try {
      return JSON.parse(response)
    } catch {
      const match = response.match(/\{[\s\S]*\}/)
      if (match) return JSON.parse(match[0])
      throw new Error('Failed to parse OpenAI JSON output')
    }
  }

  async generateATSResume(userData: any, jobDescription?: string): Promise<any> {
    const prompt = `Generate a complete ATS-optimized resume in JSON format.

User Data:
${typeof userData === 'string' ? userData : JSON.stringify(userData, null, 2)}

${jobDescription ? `Target Job Description:\n${jobDescription}` : ''}

Format response as JSON:
{
  "professionalSummary": "summary text",
  "workExperience": [
    {
      "company": "company name",
      "position": "position title",
      "duration": "duration",
      "bulletPoints": ["bullet 1", "bullet 2"]
    }
  ],
  "skills": {
    "technical": ["skill1", "skill2"],
    "soft": ["skill1", "skill2"],
    "certifications": ["cert1"]
  },
  "education": "education summary",
  "projects": "projects summary",
  "atsScore": "85",
  "keywords": ["keyword1", "keyword2"],
  "recommendations": "recommendation text"
}`

    const response = await this.generate(prompt, 'gpt-3.5-turbo', true)
    try {
      return JSON.parse(response)
    } catch {
      const match = response.match(/\{[\s\S]*\}/)
      if (match) return JSON.parse(match[0])
      throw new Error('Failed to parse OpenAI JSON output')
    }
  }
}

export const openaiClient = new OpenAIClient()
