'use client'

import React, { useState, useRef, useEffect } from 'react'
import {
  MessageSquare,
  X,
  Send,
  Bot,
  User,
  Sparkles,
  RotateCcw,
  Minimize2,
  ChevronDown,
  HelpCircle,
  ExternalLink,
} from 'lucide-react'
import Link from 'next/link'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-init-1',
    role: 'assistant',
    content: `👋 **Hi there! I'm your KernelCV AI Support Assistant.**

I'm here to help you get the most out of KernelCV:
• **ATS Optimization:** How our single-column layouts pass Fortune 500 screening.
• **Templates:** Finding the best template for software engineering, executive, or finance roles.
• **KernelCV Pro (₹9):** What's included in the lifetime unlock.
• **Exports:** How to export in Word (.docx), Vector PDF, or JSON.

What would you like to know?`,
    timestamp: 'Just now',
  },
]

const QUICK_PROMPTS = [
  '🎯 How does ATS score work?',
  '👑 What do I get in ₹9 Pro?',
  '📄 Which template for Software Engineer?',
  '📥 How to export to Word & PDF?',
  '🎨 How does Color Psychology work?',
]

export function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES)
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isOpen])

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150)
    }
  }, [isOpen])

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim()
    if (!text || isLoading) return

    const userMessage: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInputValue('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      })

      const data = await response.json()

      const assistantMessage: ChatMessage = {
        id: `ast_${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'I am having trouble connecting to the support engine. Please try asking again in a moment.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: '⚠️ Network connection issue. You can build your resume at **/builder** or upgrade to Pro at **/premium** anytime!',
          timestamp: 'Just now',
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetChat = () => {
    setMessages(INITIAL_MESSAGES)
  }

  // Simple Markdown renderer for bullet points, bolding, and headers
  const renderFormattedText = (text: string) => {
    const lines = text.split('\n')
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith('### ')) {
        return (
          <h4 key={idx} className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white mt-1.5 mb-1">
            {line.replace('### ', '')}
          </h4>
        )
      }
      // Bullet points
      if (line.startsWith('• ') || line.startsWith('- ')) {
        const content = line.replace(/^[•-]\s+/, '')
        return (
          <div key={idx} className="flex items-start gap-1.5 my-0.5 pl-1 text-[11px] sm:text-xs">
            <span className="text-blue-500 font-bold">•</span>
            <span>{parseInlineStyles(content)}</span>
          </div>
        )
      }
      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />
      }
      return (
        <p key={idx} className="text-[11px] sm:text-xs leading-relaxed my-0.5">
          {parseInlineStyles(line)}
        </p>
      )
    })
  }

  const parseInlineStyles = (content: string) => {
    // Basic bold parsing: **text**
    const parts = content.split(/(\*\*.*?\*\*)/g)
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-bold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i} className="italic text-slate-600 dark:text-slate-300">{part.slice(1, -1)}</em>
      }
      return part
    })
  }

  return (
    <div className="fixed bottom-6 left-6 z-40 font-sans print:hidden">
      {/* 1. Floating Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-4 py-3 rounded-full shadow-2xl hover:shadow-blue-500/30 transform hover:scale-105 active:scale-95 transition-all border-2 border-white/20 cursor-pointer"
          aria-label="Open AI Chat Support"
        >
          <div className="relative">
            <Bot className="w-5 h-5 !text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-blue-600 animate-pulse" />
          </div>
          <span className="font-extrabold text-xs sm:text-sm !text-white tracking-wide">
            AI Support
          </span>
          <span className="bg-white/20 text-[10px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider text-white hidden sm:inline">
            Online
          </span>
        </button>
      )}

      {/* 2. Interactive Chat Window Modal */}
      {isOpen && (
        <div className="w-[90vw] sm:w-[390px] h-[520px] max-h-[85vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden animate-slideUp">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 p-3.5 text-white flex items-center justify-between shadow-xs flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white shadow-xs">
                <Bot className="w-4.5 h-4.5 !text-white" />
              </div>
              <div>
                <h3 className="font-black text-xs sm:text-sm !text-white flex items-center gap-1.5">
                  <span>KernelCV AI Support</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </h3>
                <p className="text-[10px] text-blue-100 font-medium">Core ATS & Feature Assistant</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleResetChat}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Restart Conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Minimize Chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Guidance Pill Banner */}
          <div className="bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500 fill-current" />
              <span>Ask about ATS scoring, templates, or ₹9 Pro</span>
            </span>
            <Link href="/builder" className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5">
              <span>Builder</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </Link>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/50 dark:bg-slate-950/60 scrollbar-thin">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 text-xs shadow-xs mt-0.5">
                    <Bot className="w-3.5 h-3.5 !text-white" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3 shadow-xs text-xs ${
                    msg.role === 'user'
                      ? 'bg-blue-600 !text-white rounded-tr-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-tl-xs'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="leading-relaxed whitespace-pre-wrap !text-white font-medium">{msg.content}</p>
                  ) : (
                    <div>{renderFormattedText(msg.content)}</div>
                  )}
                  <span
                    className={`block text-[9px] mt-1.5 ${
                      msg.role === 'user' ? 'text-blue-200 text-right' : 'text-slate-400 text-left'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>

                {msg.role === 'user' && (
                  <div className="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center flex-shrink-0 text-xs shadow-xs mt-0.5">
                    <User className="w-3.5 h-3.5 !text-white" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-2 items-center text-slate-500 text-xs p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 w-fit">
                <Bot className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                <span className="text-[11px] font-medium">AI is typing...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="p-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 overflow-x-auto whitespace-nowrap scrollbar-none flex gap-1.5 flex-shrink-0">
            {QUICK_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                disabled={isLoading}
                className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex-shrink-0"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSendMessage()
            }}
            className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about ATS features, templates, Pro..."
              disabled={isLoading}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 !text-white rounded-xl shadow-xs transition-all flex items-center justify-center cursor-pointer flex-shrink-0"
              title="Send Message"
            >
              <Send className="w-4 h-4 !text-white" />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
