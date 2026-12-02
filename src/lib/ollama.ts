interface OllamaRequest {
  model: string
  prompt: string
  stream?: boolean
}

interface OllamaResponse {
  model: string
  created_at: string
  response: string
  done: boolean
}

export class OllamaClient {
  private baseUrl: string

  constructor(baseUrl: string = process.env.OLLAMA_BASE_URL || 'http://localhost:11434') {
    this.baseUrl = baseUrl
  }

  async generate(prompt: string, model: string = process.env.OLLAMA_MODEL || 'llama3.2:1b'): Promise<string> {
    try {
      // Strict fail-fast timeout to prevent worker exhaustion
      const timeoutMs = Number(process.env.AI_REQUEST_TIMEOUT_MS || 15000)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.statusText}`)
      }

      const data: OllamaResponse = await response.json()
      return data.response
    } catch (error) {
      console.error('Ollama API error:', error)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('AI service timeout - please try again or use a smaller model')
      }
      throw new Error('Failed to connect to Ollama. Please check if the AI service is running properly.')
    }
  }

  async generateSummary(personalInfo: any, experiences: any[], existingSummary?: string): Promise<string> {
    let prompt = ''
    
    if (existingSummary && existingSummary.trim()) {
      // Rephrase/optimize existing summary
      prompt = `Rephrase and optimize this professional summary to be more ATS-friendly and impactful:

Current Summary:
"${existingSummary}"

Personal Information Context:
- Name: ${personalInfo.firstName} ${personalInfo.lastName}
- Location: ${personalInfo.location || 'Not specified'}

Work Experience Context:
${experiences.map((exp: any) => `- ${exp.position} at ${exp.company} (${exp.startDate} - ${exp.endDate || 'Present'})`).join('\n')}

Please rewrite this summary to:
1. Use industry-standard keywords and terminology
2. Highlight quantifiable achievements and results
3. Be ATS-friendly (no special characters, clear formatting)
4. Demonstrate value proposition to employers
5. Include relevant skills and expertise
6. Be specific and impactful
7. Keep it 2-3 sentences, professional and keyword-rich

Return only the improved summary, no additional text.`
    } else {
      // Generate new summary from scratch
      prompt = `Generate an ATS-optimized professional summary for a resume based on the following information:

Personal Information:
- Name: ${personalInfo.firstName} ${personalInfo.lastName}
- Location: ${personalInfo.location || 'Not specified'}

Work Experience:
${experiences.map((exp: any) => `- ${exp.position} at ${exp.company} (${exp.startDate} - ${exp.endDate || 'Present'})`).join('\n')}

Please write a compelling 2-3 sentence professional summary that:
1. Uses industry-standard keywords and terminology
2. Highlights quantifiable achievements and results
3. Is ATS-friendly (no special characters, clear formatting)
4. Demonstrates value proposition to employers
5. Includes relevant skills and expertise
6. Is specific and impactful

Make it professional, keyword-rich, and optimized for Applicant Tracking Systems.`
    }

    return this.generate(prompt)
  }

  async improveBulletPoint(bulletPoint: string, context: string, bulletStyle: 'dash' | 'dot' | 'arrow' | 'number' = 'dot'): Promise<string> {
    // Map bullet style to actual character
    const bulletChars = {
      dash: '—',
      dot: '•',
      arrow: '→',
      number: '1.'
    }
    
    const bulletChar = bulletChars[bulletStyle]
    const bulletExample = bulletStyle === 'number' 
      ? '1. First point\n2. Second point\n3. Third point'
      : `${bulletChar} First point\n${bulletChar} Second point\n${bulletChar} Third point`
    
    const prompt = `Improve this resume experience description to be ATS-optimized and high-scoring with well-structured bullet points:

Original description: "${bulletPoint}"

Context: ${context}

Please rewrite this as 4-6 clear, impactful bullet points that:
1. Start each bullet with a strong action verb (Developed, Implemented, Managed, Led, etc.)
2. Include specific metrics, percentages, or quantifiable results where possible
3. Highlight the impact or outcome for the business
4. Use industry-standard keywords and terminology
5. Are ATS-friendly (no special characters except the bullet markers, clear formatting)
6. Keep each point concise (1-2 lines maximum)
7. Focus on achievements rather than just responsibilities

IMPORTANT: Format your response as separate bullet points, one per line, using the ${bulletStyle} bullet style.

${bulletStyle === 'number' 
  ? 'Use numbered bullets starting from 1. Format: "1. ", "2. ", "3. ", etc.'
  : `Use the "${bulletChar}" character at the start of each line.`}

Example format:
${bulletExample}

Now format the improved bullet points:
${bulletStyle === 'number' 
  ? '1. Developed scalable web application serving 100K+ users, improving performance by 40%\n2. Implemented automated testing framework, reducing bugs by 65% and deployment time by 30%\n3. Led team of 5 developers in agile environment, delivering features 25% ahead of schedule\n4. Optimized database queries and API endpoints, achieving 50% faster response times'
  : `${bulletChar} Developed scalable web application serving 100K+ users, improving performance by 40%\n${bulletChar} Implemented automated testing framework, reducing bugs by 65% and deployment time by 30%\n${bulletChar} Led team of 5 developers in agile environment, delivering features 25% ahead of schedule\n${bulletChar} Optimized database queries and API endpoints, achieving 50% faster response times`}

Return ONLY the bullet points in this exact format, nothing else.`

    return this.generate(prompt)
  }

  async tailorResume(resume: any, jobDescription: string): Promise<any> {
    const prompt = `Analyze this resume against the job description and provide ATS-optimization suggestions:

Job Description:
${jobDescription}

Resume Summary:
- Name: ${resume.personalInfo?.firstName} ${resume.personalInfo?.lastName}
- Experience: ${resume.experiences?.map((exp: any) => `${exp.position} at ${exp.company}`).join(', ')}
- Skills: ${resume.skills?.map((skill: any) => skill.name).join(', ')}

Please provide comprehensive ATS optimization suggestions:
1. Missing keywords from the job description that should be added
2. Suggestions for improving the professional summary to match job requirements
3. Recommendations for highlighting relevant experience and achievements
4. Skills that should be emphasized or added
5. ATS score improvement recommendations
6. Industry-specific terminology to include

Format your response as a JSON object with the following structure:
{
  "missingKeywords": ["keyword1", "keyword2"],
  "summarySuggestions": "detailed suggestion text for ATS optimization",
  "experienceRecommendations": "recommendation text for highlighting relevant experience",
  "skillEmphasis": ["skill1", "skill2"],
  "atsScore": "estimated ATS score (1-100)",
  "improvementAreas": ["area1", "area2"],
  "industryKeywords": ["keyword1", "keyword2"]
}`

    const response = await this.generate(prompt)
    
    try {
      // Extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      throw new Error('No valid JSON found in response')
    } catch (error) {
      // Fallback if JSON parsing fails
      return {
        missingKeywords: [],
        summarySuggestions: response,
        experienceRecommendations: '',
        skillEmphasis: []
      }
    }
  }

  async generateATSResume(userData: any, jobDescription?: string): Promise<any> {
    const prompt = `Generate a complete ATS-optimized resume based on the following user data:

User Data:
${JSON.stringify(userData, null, 2)}

${jobDescription ? `Target Job Description:
${jobDescription}` : ''}

Please generate a complete resume with the following sections:
1. Professional Summary (2-3 sentences, ATS-optimized)
2. Work Experience (with improved bullet points for each role)
3. Skills (organized by category, with relevant keywords)
4. Education (if provided)
5. Projects (if provided)

Requirements:
- Use industry-standard keywords and terminology
- Include quantifiable achievements and metrics
- Be ATS-friendly (no special characters, clear formatting)
- Optimize for high ATS scores
- Use strong action verbs
- Focus on achievements rather than responsibilities
- Include relevant keywords from job description if provided

Format your response as a JSON object with the following structure:
{
  "professionalSummary": "optimized summary text",
  "workExperience": [
    {
      "company": "company name",
      "position": "position title",
      "duration": "start date - end date",
      "bulletPoints": ["improved bullet point 1", "improved bullet point 2"]
    }
  ],
  "skills": {
    "technical": ["skill1", "skill2"],
    "soft": ["skill1", "skill2"],
    "certifications": ["cert1", "cert2"]
  },
  "education": "education details",
  "projects": "project details if applicable",
  "atsScore": "estimated ATS score (1-100)",
  "keywords": ["keyword1", "keyword2"],
  "recommendations": "additional optimization recommendations"
}`

    const response = await this.generate(prompt)
    
    try {
      // Extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      throw new Error('No valid JSON found in response')
    } catch (error) {
      // Fallback if JSON parsing fails
      return {
        professionalSummary: response,
        workExperience: [],
        skills: { technical: [], soft: [], certifications: [] },
        education: '',
        projects: '',
        atsScore: 'N/A',
        keywords: [],
        recommendations: 'Please review the generated content and make manual adjustments as needed.'
      }
    }
  }
}

export const ollamaClient = new OllamaClient()

// 
