'use client'

import React, { useState, useEffect } from 'react'
import { AlertTriangle, Sparkles, X, ExternalLink, Key, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface StatusResponse {
  status: 'available' | 'unavailable'
  services: {
    gemini: boolean
    openai: boolean
    ollama: boolean
  }
  primaryProvider: string
  hasGeminiKey: boolean
  hasOpenAIKey: boolean
}

export function AIStatusBanner() {
  const [isVisible, setIsVisible] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [statusData, setStatusData] = useState<StatusResponse | null>(null)

  useEffect(() => {
    const checkAIStatus = async () => {
      try {
        const response = await fetch('/api/ai/status', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        })

        const data: StatusResponse = await response.json()
        setStatusData(data)

        if (!response.ok || data.status !== 'available') {
          setIsVisible(true)
        } else {
          setIsVisible(false)
        }
      } catch (error) {
        setIsVisible(true)
      } finally {
        setIsChecking(false)
      }
    }

    checkAIStatus()
  }, [])

  if (isChecking || !isVisible) {
    return null
  }

  return (
    <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 p-4 mb-6 rounded-r-lg shadow-sm">
      <div className="flex items-start">
        <div className="flex-shrink-0 mt-0.5">
          <Sparkles className="h-5 w-5 text-amber-600" />
        </div>
        <div className="ml-3 flex-1 text-gray-800">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-amber-900">
              AI Features Setup Required (Google Gemini API)
            </h3>
            <button
              onClick={() => setIsVisible(false)}
              className="text-amber-700 hover:text-amber-900 p-1"
              title="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-2 text-sm text-amber-800 space-y-2">
            <p>
              Your AI-powered resume features (Professional Summary Generator, Experience Bullet Improver, ATS Scorer, and Job Tailoring) use <strong>Google Gemini API</strong>.
            </p>

            <div className="bg-white/80 rounded-md p-3 border border-amber-200 space-y-2">
              <p className="font-medium text-amber-900 flex items-center gap-1.5">
                <Key className="w-4 h-4 text-amber-600" /> Quick 1-Minute Setup:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-xs text-gray-700">
                <li>
                  Get a free API key from{' '}
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 font-semibold underline inline-flex items-center hover:text-blue-800"
                  >
                    Google AI Studio <ExternalLink className="w-3 h-3 ml-0.5" />
                  </a>
                </li>
                <li>
                  Open your <code className="bg-gray-100 text-gray-900 px-1 py-0.5 rounded font-mono">.env.local</code> file in this project
                </li>
                <li>
                  Set <code className="bg-gray-100 text-gray-900 px-1 py-0.5 rounded font-mono">GEMINI_API_KEY=your_key_here</code>
                </li>
                <li>Restart or refresh the page</li>
              </ol>
            </div>

            <p className="text-xs text-amber-700">
              <em>Tip:</em> You can also configure OpenAI (<code className="bg-amber-100 px-1 rounded">OPENAI_API_KEY</code>) or local Ollama if preferred.
            </p>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs">
                Get Free Gemini API Key <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
            </a>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsVisible(false)}
              className="text-amber-800 border-amber-300 hover:bg-amber-100 text-xs"
            >
              Continue Without AI
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
