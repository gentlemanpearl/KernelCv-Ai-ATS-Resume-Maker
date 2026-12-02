# ResumeAI - AI-Powered Resume Builder

A modern, privacy-first resume builder powered by AI. Create professional, ATS-optimized resumes with the help of local AI models.

## Features

- 🤖 **AI-Powered Content Generation**: Generate professional summaries and improve bullet points
- 🎯 **ATS Optimization**: Real-time ATS score feedback and keyword suggestions
- 🔒 **Privacy-First**: Your data stays on your device with local AI models
- ⚡ **Lightning Fast**: Build resumes in minutes with real-time preview
- 📄 **Multiple Templates**: Classic, Modern, and Creative designs
- 📤 **Export Options**: PDF, DOCX, and JSON formats
- 👥 **Collaboration**: Share resumes for feedback and comments
- 🎮 **Gamification**: Progress tracking and achievement system

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, TailwindCSS
- **Authentication**: NextAuth.js with Google/GitHub providers
- **Database**: Prisma with SQLite (local dev) / PostgreSQL (production)
- **AI**: Ollama for local AI processing
- **UI Components**: Custom components with Lucide React icons
- **State Management**: React Context API

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Ollama (for AI features) - [Install Ollama](https://ollama.ai/)

### AI Features Setup (Google Gemini API - Recommended)

The application supports **Google Gemini API** for fast, high-quality, ATS-optimized AI features with a free tier.

1. **Get an API Key**:
   - Go to [Google AI Studio](https://aistudio.google.com/app/apikey) and create a free API key.

2. **Add to `.env.local`**:
   ```env
   AI_PROVIDER="gemini"
   GEMINI_API_KEY="your-gemini-api-key-here"
   GEMINI_MODEL="gemini-1.5-flash"
   ```

3. **Alternative Providers**:
   - **OpenAI**: Set `AI_PROVIDER="openai"` and `OPENAI_API_KEY="your-key"`
   - **Local Ollama**: Set `AI_PROVIDER="ollama"`, install from [ollama.ai](https://ollama.ai/), and run `ollama serve`

### Troubleshooting AI Features

- **"GEMINI_API_KEY is not configured"**: Add your API key to `.env.local` and restart the development server.
- **AI features disabled**: Check the status banner at the top of the resume builder or call `/api/ai/status`.

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd resume
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory:
   ```env
   # Database
   DATABASE_URL="file:./dev.db"

   # NextAuth.js
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-secret-key-here"

   # Google OAuth (optional)
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"

   # GitHub OAuth (optional)
   GITHUB_ID="your-github-client-id"
   GITHUB_SECRET="your-github-client-secret"

   # Ollama (for AI features)
   OLLAMA_BASE_URL="http://localhost:11434"
   ```

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Start Ollama (for AI features)**
   ```bash
   # Install a model (e.g., llama3.2)
   ollama pull llama3.2
   
   # Start Ollama server
   ollama serve
   ```

6. **Run the development server**
   ```bash
   npm run dev
   ```

7. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## OAuth Setup (Optional)

### Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add `http://localhost:3000/api/auth/callback/google` to authorized redirect URIs

### GitHub OAuth
1. Go to GitHub Settings > Developer settings > OAuth Apps
2. Create a new OAuth App
3. Set Authorization callback URL to `http://localhost:3000/api/auth/callback/github`

## AI Features Setup

1. **Google Gemini (Recommended)**
   - Create a free key at [Google AI Studio](https://aistudio.google.com/app/apikey)
   - In `.env.local`, set:
     ```env
     AI_PROVIDER="gemini"
     GEMINI_API_KEY="your-gemini-key"
     GEMINI_MODEL="gemini-1.5-flash"
     ```

2. **OpenAI (Optional)**
   - Set `AI_PROVIDER="openai"` and `OPENAI_API_KEY="your-openai-key"`

3. **Local Ollama (Optional)**
   - Download from [ollama.ai](https://ollama.ai/)
   - Run `ollama pull llama3.2` and `ollama serve`
   - Set `AI_PROVIDER="ollama"` in `.env.local`

## Project Structure

```
src/
├── app/                    # Next.js app router
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── builder/           # Resume builder
│   └── page.tsx           # Landing page
├── components/            # React components
│   ├── forms/             # Form components
│   ├── preview/           # Resume preview
│   └── ui/                # UI components
├── contexts/              # React contexts
├── lib/                   # Utility functions
└── types/                 # TypeScript types
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npx prisma studio` - Open Prisma Studio
- `npx prisma generate` - Generate Prisma client
- `npx prisma db push` - Push schema to database

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Other Platforms

The app can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- DigitalOcean App Platform
- AWS Amplify

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

- 📧 Email: support@resumeai.com
- 💬 Discord: [Join our community](https://discord.gg/resumeai)
- 📖 Documentation: [docs.resumeai.com](https://docs.resumeai.com)

## Roadmap

- [ ] Voice input for resume content
- [ ] Advanced ATS scoring
- [ ] Resume templates marketplace
- [ ] Team collaboration features
- [ ] Mobile app
- [ ] Integration with job boards
- [ ] Advanced analytics

---

Made with ❤️ by the ResumeAI team