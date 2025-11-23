# 📱 Smart Gadget Advisor

**AI-Powered Phone Recommendation System with Live Web Scraping & Intelligent Query Understanding**

An intelligent phone recommendation system that scrapes live data from Flipkart and uses Google Gemini AI to understand your needs and recommend the perfect phone.

---

## 🌟 Overview

Smart Gadget Advisor is a full-stack web application that helps users find the perfect smartphone by:
- **Understanding natural language queries** using AI (e.g., "best gaming phone under 30k")
- **Scraping live data** from Flipkart in real-time
- **Ranking phones intelligently** based on detected priorities (Gaming, Camera, Battery, etc.)
- **Providing contextual chat** to answer questions about the recommended phones

---

## ✨ Key Features

### 🧠 **Intelligent Query Understanding**
- Powered by **Google Gemini 1.5 Flash**
- Detects user intent from natural language
- Extracts budget, priority, and requirements automatically
- Example: "best gaming phone trending now" → Priority: Gaming, Query: "gaming smartphone"

### 🌐 **Live Web Scraping**
- Real-time data from Flipkart (no stale database)
- Scrapes 6 phones per search
- Extracts: Name, Price, RAM, Storage, Processor, Camera, Battery, Display, Rating, Description
- Uses **Selenium + BeautifulSoup**

### ⚖️ **Smart Ranking System**
- Priority-based weighted scoring
- Different weights for different use cases:
  - **Gaming**: RAM (30%), Processor (25%), Battery (15%)
  - **Camera**: Camera (35%), Display (20%), RAM (15%)
  - **Battery**: Battery (40%), Price (20%), RAM (15%)
  - **Value for Money**: Price (30%), Rating (25%), RAM (20%)

### 💬 **AI Chat Advisor**
- Powered by **Google Gemini 2.5 Flash**
- Context-aware (knows about your search results)
- Ask questions like "Which of these is best for PUBG?"
- Markdown-formatted responses

### 🎨 **Modern UI**
- React + Vite frontend
- Glassmorphism design
- Smooth animations with Framer Motion
- Responsive layout

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React + Vite)                   │
│                   http://localhost:5173                      │
└──────────────────┬──────────────────────────────────────────┘
                   │ REST API
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                 BACKEND (FastAPI + Python)                   │
│                   http://localhost:8000                      │
│  ┌──────────────┬──────────────┬──────────────┬───────────┐ │
│  │Query Analyzer│Data Fetcher  │Recommender   │Chat Agent │ │
│  │(Gemini 1.5)  │(Web Scraper) │(Scoring)     │(Gemini 2.5)│ │
│  └──────────────┴──────────────┴──────────────┴───────────┘ │
└──────────────────┬──────────────────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        ▼                     ▼
┌──────────────┐    ┌──────────────┐
│Flipkart      │    │Google Gemini │
│(Web Scraping)│    │API (LLM)     │
└──────────────┘    └──────────────┘
```

---

## 🛠️ Tech Stack

### Backend
- **FastAPI**: REST API server
- **Python 3.x**: Core language
- **Selenium**: Browser automation for scraping
- **BeautifulSoup4**: HTML parsing
- **Pandas**: Data manipulation
- **ChromaDB**: Vector database for caching
- **Google Gemini API**: LLM for query analysis and chat

### Frontend
- **React**: UI framework
- **Vite**: Build tool & dev server
- **Axios**: HTTP client
- **ReactMarkdown**: Markdown rendering
- **Framer Motion**: Animations

---

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- Google Gemini API key
- Chrome browser (for Selenium)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd gen_ai
```

2. **Install Python dependencies**
```bash
pip install -r requirements.txt
```

3. **Install frontend dependencies**
```bash
cd frontend
npm install
cd ..
```

4. **Set up environment variables**
Create a `.env` file in the root directory:
```
GOOGLE_API_KEY=your_gemini_api_key_here
```

5. **Run the backend server**
```bash
python server.py
```
Server will start at `http://localhost:8000`

6. **Run the frontend (in a new terminal)**
```bash
cd frontend
npm run dev
```
Frontend will start at `http://localhost:5173`

7. **Open your browser**
Navigate to `http://localhost:5173`

---

## 📖 How to Use

### 1. **Search for Phones**
- Enter a natural language query (e.g., "best gaming phone under 30k")
- Optionally set filters (RAM, Storage, Camera, Battery, Budget)
- Click "Find My Phone 🚀"
- Wait 30-90 seconds for live scraping

### 2. **View Results**
- Browse recommended phones
- See AI-generated insights for each phone
- Click "View Details" for full specifications
- Click "Buy on Flipkart" to purchase

### 3. **Chat with AI**
- Click the chat button (bottom right)
- Ask questions about the phones
- Get personalized recommendations

---

## 🔍 Example Queries

- "best gaming phone under 30000"
- "phone for vlogging under 40k"
- "cheap phone for student"
- "phone with good battery life"
- "best camera phone trending now"

---

## ⚡ Performance

- **Query Analysis**: ~500ms (Gemini API)
- **Web Scraping**: ~60-90 seconds (6 phones)
- **Ranking**: ~100ms
- **Total**: ~90-100 seconds per search

**Note**: The system scrapes live data, so it takes time. The loading message will keep you informed!

---

## 📁 Project Structure

```
gen_ai/
├── server.py              # FastAPI server
├── agents/
│   ├── query_analyzer.py  # Query understanding (Gemini)
│   ├── fetch_data.py      # Data fetching orchestrator
│   ├── web_scraper.py     # Flipkart scraper (Selenium)
│   ├── recommend.py       # Ranking & scoring
│   └── chat_agent.py      # Chat advisor (Gemini)
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Main React component
│   │   └── App.css        # Styling
│   └── index.html
├── cache/                 # ChromaDB storage
├── requirements.txt       # Python dependencies
└── README.md
```

---

## 🎯 Key Agents

### 1. **QueryAnalyzerAgent**
- Uses Gemini 1.5 Flash
- Extracts: budget, priority, requirements
- Optimizes search query for Flipkart

### 2. **WebScraperAgent**
- Uses Selenium + BeautifulSoup
- Scrapes product details from Flipkart
- Generates fallback descriptions using Gemini

### 3. **RecommenderAgent**
- Priority-based weighted scoring
- Normalizes specs (0-1 range)
- Generates AI insights for each phone

### 4. **ChatAdvisorAgent**
- Uses Gemini 2.5 Flash
- Context-aware (knows search results)
- Markdown-formatted responses

---

## 🐛 Troubleshooting

### "Request timed out"
- The system scrapes live data, which takes 60-90 seconds
- If Flipkart is slow, it might timeout (120s limit)
- Solution: Try again or reduce `max_phones` in `server.py`

### "No phones found"
- Check if Flipkart is accessible
- Try a different query
- Check server logs for errors

### "Gemini API error"
- Verify your API key in `.env`
- Check API quota limits
- Ensure `google-generativeai` is installed

---

## 📝 License

This project is for educational purposes.

---

## 🙏 Acknowledgments

- **Google Gemini**: For powerful LLM capabilities
- **Flipkart**: For product data
- **React + Vite**: For modern frontend development
- **FastAPI**: For fast, elegant backend APIs

---

## 📧 Contact

For questions or issues, please open an issue on GitHub.

---

**Built with ❤️ using AI and modern web technologies**
