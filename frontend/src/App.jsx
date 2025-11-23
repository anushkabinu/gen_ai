import { useState } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'
import { motion, AnimatePresence } from 'framer-motion'
import './App.css'

const API_URL = 'http://localhost:8000';

function App() {
  const [query, setQuery] = useState('')
  const [phones, setPhones] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedPhone, setSelectedPhone] = useState(null)
  const [chatMessage, setChatMessage] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [showChat, setShowChat] = useState(false)

  const [filters, setFilters] = useState({
    use_ram: false,
    min_ram: 6,
    use_storage: false,
    min_storage: 128,
    use_camera: false,
    min_camera: 48,
    use_battery: false,
    min_battery: 4500,
    use_display: false,
    min_display: 6.0,
    use_budget: false,
    max_price: 50000,
    use_processor: false,
    processor_brand: ''
  })

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const searchPhones = async (e) => {
    if (e) e.preventDefault()
    setLoading(true)
    console.log('🔍 Starting search for:', query)
    try {
      const payload = {
        query,
        min_ram: filters.use_ram ? filters.min_ram : null,
        min_storage: filters.use_storage ? filters.min_storage : null,
        min_camera: filters.use_camera ? filters.min_camera : null,
        min_battery: filters.use_battery ? filters.min_battery : null,
        min_display: filters.use_display ? filters.min_display : null,
        max_price: filters.use_budget ? parseInt(filters.max_price) : null,
        processor_brand: filters.use_processor ? filters.processor_brand : null
      }
      console.log('📤 Sending payload:', payload)
      const res = await axios.post(`${API_URL}/search`, payload, {
        timeout: 180000 // 180 second timeout (3 minutes)
      })

      console.log('✅ Response received:', res.data)
      console.log('📱 Number of phones:', res.data.phones?.length || 0)
      setPhones(res.data.phones || [])

      // Scroll to results
      setTimeout(() => {
        const resultsSection = document.getElementById('results')
        if (resultsSection) {
          resultsSection.scrollIntoView({ behavior: 'smooth' })
        }
      }, 100)

    } catch (err) {
      console.error('❌ Search error:', err)
      console.error('Error details:', err.response?.data || err.message)
      alert(`Failed to fetch phones: ${err.response?.data?.detail || err.message}`)
    } finally {
      setLoading(false)
      console.log('✅ Search complete')
    }
  }

  const sendChatMessage = async (e) => {
    e.preventDefault()
    if (!chatMessage.trim()) return

    console.log('💬 Sending chat message:', chatMessage)
    const newHistory = [...chatHistory, { role: 'user', content: chatMessage }]
    setChatHistory(newHistory)
    setChatMessage('')

    try {
      console.log('📤 Posting to /chat endpoint...')
      const res = await axios.post(`${API_URL}/chat`, {
        message: chatMessage,
        history: newHistory
      }, {
        timeout: 30000
      })
      console.log('✅ Chat response received:', res.data)
      setChatHistory([...newHistory, { role: 'model', content: res.data.response }])
    } catch (err) {
      console.error('❌ Chat error:', err)
      console.error('Error details:', err.response?.data || err.message)
      setChatHistory([...newHistory, {
        role: 'model',
        content: `Sorry, I encountered an error: ${err.response?.data?.detail || err.message}`
      }])
    }
  }

  const FilterCard = ({ title, icon, children }) => (
    <div className="filter-card">
      <div className="filter-header">
        <span className="filter-icon">{icon}</span>
        <h3 className="filter-title">{title}</h3>
      </div>
      {children}
    </div>
  )

  const ToggleFilter = ({ label, checked, onChange }) => (
    <div className="toggle-container" onClick={() => onChange(!checked)}>
      <span className="toggle-label">{label}</span>
      <div className={`toggle-switch ${checked ? 'active' : ''}`}>
        <div className="toggle-knob" />
      </div>
    </div>
  )

  const SliderFilter = ({ value, min, max, step, unit, onChange, disabled }) => (
    <div className={`slider-container ${disabled ? 'disabled' : ''}`}>
      <div className="slider-header">
        <span className="slider-value">{value}{unit}</span>
        <span className="slider-range">{min} - {max}{unit}</span>
      </div>
      <input
        type="range"
        className="range-input"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={disabled}
      />
    </div>
  )

  return (
    <div className="app-container">
      <div className="background-glow"></div>

      {/* Navbar */}
      <nav className="navbar">
        <div className="logo">
          <span className="logo-icon">⚡</span>
          <span className="logo-text">GadgetGenius</span>
        </div>
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#about">About</a>
          <button className="nav-btn">Get Started</button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="hero-content"
        >
          <h1 className="hero-title">
            Discover Your <br />
            <span className="gradient-text">Perfect Smartphone</span>
          </h1>
          <p className="hero-subtitle">
            AI-powered recommendations based on your unique needs.
            Stop searching, start finding.
          </p>

          <div className="hero-search-container">
            <form onSubmit={searchPhones} className="search-bar-wrapper">
              <input
                type="text"
                className="hero-search-input"
                placeholder="What are you looking for? (e.g., 'Best camera phone under 30k')"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="search-btn-icon">
                🔍
              </button>
            </form>
          </div>
        </motion.div>

        {/* Floating Elements Animation */}
        <div className="hero-visuals">
          <div className="floating-orb orb-1"></div>
          <div className="floating-orb orb-2"></div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="main-content">

        {/* Filters Section */}
        <section className="filters-section">
          <div className="section-header">
            <h2>Refine Your Search</h2>
            <p>Customize specs to find exactly what you need</p>
          </div>

          <div className="filters-grid">
            <FilterCard title="Performance" icon="🚀">
              <div className="filter-item">
                <ToggleFilter
                  label="Minimum RAM"
                  checked={filters.use_ram}
                  onChange={(v) => handleFilterChange('use_ram', v)}
                />
                <SliderFilter
                  value={filters.min_ram}
                  min={2}
                  max={24}
                  step={2}
                  unit="GB"
                  onChange={(v) => handleFilterChange('min_ram', v)}
                  disabled={!filters.use_ram}
                />
              </div>
              <div className="filter-item">
                <ToggleFilter
                  label="Minimum Storage"
                  checked={filters.use_storage}
                  onChange={(v) => handleFilterChange('use_storage', v)}
                />
                <SliderFilter
                  value={filters.min_storage}
                  min={32}
                  max={1024}
                  step={32}
                  unit="GB"
                  onChange={(v) => handleFilterChange('min_storage', v)}
                  disabled={!filters.use_storage}
                />
              </div>
              <div className="filter-item">
                <ToggleFilter
                  label="Processor Brand"
                  checked={filters.use_processor}
                  onChange={(v) => handleFilterChange('use_processor', v)}
                />
                <input
                  type="text"
                  className="text-input-field"
                  placeholder="e.g., Snapdragon"
                  value={filters.processor_brand}
                  onChange={(e) => handleFilterChange('processor_brand', e.target.value)}
                  disabled={!filters.use_processor}
                />
              </div>
            </FilterCard>

            <FilterCard title="Camera & Display" icon="📸">
              <div className="filter-item">
                <ToggleFilter
                  label="Minimum Camera"
                  checked={filters.use_camera}
                  onChange={(v) => handleFilterChange('use_camera', v)}
                />
                <SliderFilter
                  value={filters.min_camera}
                  min={8}
                  max={200}
                  step={4}
                  unit="MP"
                  onChange={(v) => handleFilterChange('min_camera', v)}
                  disabled={!filters.use_camera}
                />
              </div>
              <div className="filter-item">
                <ToggleFilter
                  label="Minimum Display"
                  checked={filters.use_display}
                  onChange={(v) => handleFilterChange('use_display', v)}
                />
                <SliderFilter
                  value={filters.min_display}
                  min={4}
                  max={7}
                  step={0.1}
                  unit='"'
                  onChange={(v) => handleFilterChange('min_display', v)}
                  disabled={!filters.use_display}
                />
              </div>
            </FilterCard>

            <FilterCard title="Power & Budget" icon="⚡">
              <div className="filter-item">
                <ToggleFilter
                  label="Minimum Battery"
                  checked={filters.use_battery}
                  onChange={(v) => handleFilterChange('use_battery', v)}
                />
                <SliderFilter
                  value={filters.min_battery}
                  min={3000}
                  max={7000}
                  step={100}
                  unit="mAh"
                  onChange={(v) => handleFilterChange('min_battery', v)}
                  disabled={!filters.use_battery}
                />
              </div>
              <div className="filter-item">
                <ToggleFilter
                  label="Maximum Budget"
                  checked={filters.use_budget}
                  onChange={(v) => handleFilterChange('use_budget', v)}
                />
                <SliderFilter
                  value={filters.max_price}
                  min={5000}
                  max={200000}
                  step={5000}
                  unit="₹"
                  onChange={(v) => handleFilterChange('max_price', v)}
                  disabled={!filters.use_budget}
                />
              </div>
            </FilterCard>
          </div>

          <div className="search-action-container">
            <button className="main-search-btn" onClick={searchPhones}>
              {loading ? 'Searching...' : 'Find My Phone 🚀'}
            </button>
          </div>
        </section>

        {/* Results Section */}
        <section className="results-section" id="results">
          {loading && (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Scraping live data from Flipkart... this may take up to 2 minutes...</p>
              <p style={{ fontSize: '0.9rem', opacity: 0.8, marginTop: '5px' }}>We're analyzing thousands of reviews for you! 🕵️‍♂️</p>
            </div>
          )}



          {!loading && phones.length > 0 && (
            <div className="results-header">
              <h2>Top Recommendations</h2>
              <p>Based on your preferences</p>
            </div>
          )}

          <div className="results-grid">
            <AnimatePresence>
              {phones.map((phone, index) => (
                <motion.div
                  key={index}
                  className="phone-card"
                  onClick={() => setSelectedPhone(phone)}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.1, duration: 0.4 }}
                  whileHover={{ y: -10, transition: { duration: 0.2 } }}
                >
                  <div className="card-image-section">
                    <img
                      src={phone.image_url || 'https://via.placeholder.com/300x400?text=No+Image'}
                      alt={phone.full_name || phone.name}
                      className="phone-image"
                    />
                    <div className="card-overlay"></div>
                    {phone.recommendation_score && (
                      <div className="match-badge">
                        {Math.round(phone.recommendation_score)}% Match
                      </div>
                    )}
                    {phone.rating && phone.rating > 0 && (
                      <div className="rating-badge">
                        ⭐ {phone.rating}
                      </div>
                    )}
                  </div>
                  <div className="card-content">
                    <h3 className="phone-name">{phone.full_name || phone.name || 'Unknown Phone'}</h3>
                    <div className="phone-price">
                      {phone.price ? `₹${phone.price.toLocaleString()}` : 'Price N/A'}
                    </div>
                    <div className="specs-row">
                      <span className="spec-tag">{phone.ram || '?'}GB RAM</span>
                      <span className="spec-tag">{phone.storage || '?'}GB</span>
                      <span className="spec-tag">📸 {phone.camera_mp || '?'}MP</span>
                    </div>

                    {/* AI Insight */}
                    {phone.ai_insight && (
                      <div className="ai-insight-card">
                        <span className="insight-icon">💡</span>
                        <p className="insight-text">{phone.ai_insight}</p>
                      </div>
                    )}

                    {/* Description Preview */}
                    {phone.description && phone.description !== 'N/A' && (
                      <div className="description-preview">
                        <p className="description-text">
                          {phone.description.length > 120
                            ? `${phone.description.substring(0, 120)}...`
                            : phone.description}
                        </p>
                      </div>
                    )}

                    <a
                      href={phone.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="card-action-btn"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View Details
                    </a>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* Modal */}
        <AnimatePresence>
          {selectedPhone && (
            <motion.div
              className="modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPhone(null)}
            >
              <motion.div
                className="modal-container"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <button className="close-button" onClick={() => setSelectedPhone(null)}>×</button>

                <div className="modal-image-side">
                  <img
                    src={selectedPhone.image_url}
                    alt={selectedPhone.full_name || selectedPhone.name}
                    className="modal-phone-image"
                  />
                </div>

                <div className="modal-content-side">
                  <h2 className="modal-title">{selectedPhone.full_name || selectedPhone.name || 'Unknown Phone'}</h2>
                  <div className="modal-price">
                    {selectedPhone.price ? `₹${selectedPhone.price.toLocaleString()}` : 'Price N/A'}
                  </div>

                  {selectedPhone.rating && selectedPhone.rating > 0 && (
                    <div className="modal-rating">⭐ {selectedPhone.rating} / 5</div>
                  )}

                  <div className="specs-grid">
                    <div className="spec-item">
                      <div className="spec-label">Processor</div>
                      <div className="spec-value">{selectedPhone.processor || 'N/A'}</div>
                    </div>
                    <div className="spec-item">
                      <div className="spec-label">RAM</div>
                      <div className="spec-value">{selectedPhone.ram || '?'}GB</div>
                    </div>
                    <div className="spec-item">
                      <div className="spec-label">Storage</div>
                      <div className="spec-value">{selectedPhone.storage || '?'}GB</div>
                    </div>
                    <div className="spec-item">
                      <div className="spec-label">Camera</div>
                      <div className="spec-value">{selectedPhone.camera_mp}MP</div>
                    </div>
                    <div className="spec-item">
                      <div className="spec-label">Battery</div>
                      <div className="spec-value">{selectedPhone.battery_mah}mAh</div>
                    </div>
                    <div className="spec-item">
                      <div className="spec-label">Display</div>
                      <div className="spec-value">{selectedPhone.display_inches}" inches</div>
                    </div>
                  </div>

                  {selectedPhone.url && (
                    <a
                      href={selectedPhone.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flipkart-button"
                    >
                      🛒 Buy on Flipkart
                    </a>
                  )}

                  <div className="description-section">
                    <h3>Product Description</h3>
                    <ReactMarkdown>{selectedPhone.description || 'No description available.'}</ReactMarkdown>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat */}
        <motion.button
          className="chat-fab"
          onClick={() => setShowChat(!showChat)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          🤖
        </motion.button>

        <AnimatePresence>
          {showChat && (
            <motion.div
              className="chat-window"
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
            >
              <div className="chat-header">
                <h3>AI Advisor</h3>
                <button className="chat-close" onClick={() => setShowChat(false)}>×</button>
              </div>
              <div className="chat-messages">
                {chatHistory.map((msg, i) => (
                  <div key={i} className={`chat-message ${msg.role}`}>
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ))}
              </div>
              <form onSubmit={sendChatMessage} className="chat-input-container">
                <input
                  type="text"
                  className="chat-input"
                  placeholder="Ask for advice..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                />
                <button type="submit" className="chat-send">➤</button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      {/* Modal */}
      <AnimatePresence>
        {selectedPhone && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhone(null)}
          >
            <motion.div
              className="modal-container"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="close-button" onClick={() => setSelectedPhone(null)}>×</button>

              <div className="modal-image-side">
                <img
                  src={selectedPhone.image_url}
                  alt={selectedPhone.full_name || selectedPhone.name}
                  className="modal-phone-image"
                />
              </div>

              <div className="modal-content-side">
                <h2 className="modal-title">{selectedPhone.full_name || selectedPhone.name || 'Unknown Phone'}</h2>
                <div className="modal-price">
                  {selectedPhone.price ? `₹${selectedPhone.price.toLocaleString()}` : 'Price N/A'}
                </div>

                {selectedPhone.rating && selectedPhone.rating > 0 && (
                  <div className="modal-rating">⭐ {selectedPhone.rating} / 5</div>
                )}

                <div className="specs-grid">
                  <div className="spec-item">
                    <div className="spec-label">Processor</div>
                    <div className="spec-value">{selectedPhone.processor || 'N/A'}</div>
                  </div>
                  <div className="spec-item">
                    <div className="spec-label">RAM</div>
                    <div className="spec-value">{selectedPhone.ram || '?'}GB</div>
                  </div>
                  <div className="spec-item">
                    <div className="spec-label">Storage</div>
                    <div className="spec-value">{selectedPhone.storage || '?'}GB</div>
                  </div>
                  <div className="spec-item">
                    <div className="spec-label">Camera</div>
                    <div className="spec-value">{selectedPhone.camera_mp}MP</div>
                  </div>
                  <div className="spec-item">
                    <div className="spec-label">Battery</div>
                    <div className="spec-value">{selectedPhone.battery_mah}mAh</div>
                  </div>
                  <div className="spec-item">
                    <div className="spec-label">Display</div>
                    <div className="spec-value">{selectedPhone.display_inches}" inches</div>
                  </div>
                </div>

                {selectedPhone.url && (
                  <a
                    href={selectedPhone.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flipkart-button"
                  >
                    🛒 Buy on Flipkart
                  </a>
                )}

                <div className="description-section">
                  <h3>Product Description</h3>
                  <ReactMarkdown>{selectedPhone.description || 'No description available.'}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat */}
      <motion.button
        className="chat-fab"
        onClick={() => setShowChat(!showChat)}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        💬
      </motion.button>

      <AnimatePresence>
        {showChat && (
          <motion.div
            className="chat-window"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
          >
            <div className="chat-header">
              <h3>AI Advisor</h3>
              <button className="chat-close" onClick={() => setShowChat(false)}>×</button>
            </div>
            <div className="chat-messages">
              {chatHistory.map((msg, i) => (
                <div key={i} className={`chat-message ${msg.role}`}>
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ))}
            </div>
            <form onSubmit={sendChatMessage} className="chat-input-container">
              <input
                type="text"
                className="chat-input"
                placeholder="Ask for advice..."
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
              />
              <button type="submit" className="chat-send">➤</button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
