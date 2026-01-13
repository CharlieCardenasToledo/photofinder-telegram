import React, { useState, useEffect, useMemo, useRef } from 'react'
import TinderCard from 'react-tinder-card'
import axios from 'axios'
import { Heart, X, Download } from 'lucide-react'
import './index.css'

// IMPORTANT: Set this to your Render Backend URL
// For local dev, you can use 'http://localhost:3000'
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function App() {
    const [characters, setCharacters] = useState([])
    const [lastDirection, setLastDirection] = useState()
    // Store refs to trigger swipe manually
    const childRefs = useMemo(() => Array(characters.length).fill(0).map(i => React.createRef()), [characters.length])

    // Tracking index manually because state updates are too slow for rapid swipes
    const [currentIndex, setCurrentIndex] = useState(0)
    const currentIndexRef = useRef(currentIndex)
    // Key to force re-render of cards
    const [resetKey, setResetKey] = useState(0)

    useEffect(() => {
        fetchPhotos();
    }, []);

    const fetchPhotos = async () => {
        try {
            // Fetch from your backend
            const res = await axios.get(`${API_URL}/api/photos`);
            // console.log("Photos loaded:", res.data); // Removed console.log as per new snippet

            // Transform Supabase data to Card format
            const formattedData = res.data.map(photo => ({
                telegram_file_id: photo.telegram_file_id,
                // We point the image URL to our Proxy
                url: `${API_URL}/api/image/${photo.telegram_file_id}`,
                caption: photo.caption || 'Sin título'
            }));

            setCharacters(formattedData);
            // Initialize index to the last element (top of stack)
            setCurrentIndex(formattedData.length - 1)
            currentIndexRef.current = formattedData.length - 1

        } catch (error) {
            console.error(error);
        }
    }

    const updateCurrentIndex = (val) => {
        setCurrentIndex(val)
        currentIndexRef.current = val
    }

    const restart = async () => {
        // Small delay to ensure state transition
        setCurrentIndex(characters.length - 1)
        currentIndexRef.current = characters.length - 1
        setResetKey(prev => prev + 1)
    }

    const swiped = (direction, nameToDelete, index) => {
        setLastDirection(direction)
        updateCurrentIndex(index - 1)
    }

    const outOfFrame = (name, index) => {
        // console.log(name + ' left the screen', index) // Commented out as per new snippet
        // Optional: Could remove from array here, but better to just track index
    }

    const swipe = async (dir) => {
        if (currentIndexRef.current >= 0 && childRefs[currentIndexRef.current].current) {
            await childRefs[currentIndexRef.current].current.swipe(dir)
        }
    }

    const handleRightSwipe = async () => {
        // 1. Get current character to download
        const currentIdx = currentIndexRef.current;
        if (currentIdx >= 0 && characters[currentIdx]) {
            handleDownload(characters[currentIdx]);

            // 2. Trigger Swipe Right Animation
            await swipe('right');
        } else {
            // If no more photos (index -1), try to restart automatically or rely on the UI button
            // If user clicks download when empty, restart
            restart();
        }
    }

    const handleDownload = (character) => {
        // Redirect to backend proxy download
        // Use the proxy URL directly for download
        const link = document.createElement('a');
        link.href = character.url;
        link.download = `photo-${character.telegram_file_id}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    return (
        <div className='app'>
            <h1>PhotoFinder</h1>

            {/* Photo Counter */}
            {characters.length > 0 && currentIndex >= 0 && (
                <div style={{
                    color: 'rgba(255,255,255,0.8)',
                    marginBottom: '10px',
                    fontSize: '0.9rem',
                    background: 'rgba(0,0,0,0.2)',
                    padding: '5px 15px',
                    borderRadius: '20px'
                }}>
                    Foto {characters.length - currentIndex} de {characters.length}
                </div>
            )}

            <div className='cardContainer'>
                {/* Helper message behind cards */}
                <div style={{
                    position: 'absolute',
                    zIndex: -1,
                    textAlign: 'center',
                    color: 'white',
                    top: '50%', width: '100%', transform: 'translateY(-50%)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px'
                }}>
                    <div>
                        <h2>No hay más fotos</h2>
                        <p>Sube más al Bot @PhotoFinderUideBot</p>
                    </div>

                    <button
                        onClick={restart}
                        style={{
                            padding: '12px 24px',
                            borderRadius: '30px',
                            border: '2px solid white',
                            background: 'transparent',
                            color: 'white',
                            fontSize: '1rem',
                            cursor: 'pointer',
                            fontWeight: 'bold'
                        }}
                    >
                        🔄 Volver al inicio
                    </button>
                </div>

                {/* We use resetKey to force re-mounting of the list effectively "Resetting" the swipes */}
                <div key={resetKey} style={{ width: '100%', height: '100%', position: 'absolute' }}>
                    {characters.map((character, index) => (
                        <TinderCard
                            ref={childRefs[index]}
                            className='swipe'
                            key={character.telegram_file_id}
                            onSwipe={(dir) => swiped(dir, character.caption, index)}
                            onCardLeftScreen={() => outOfFrame(character.caption, index)}
                        >
                            <div
                                style={{ backgroundImage: 'url(' + character.url + ')' }}
                                className='card'
                            >
                                <div className='cardInfo'>
                                    <h3>{character.caption || 'Sin título'}</h3>
                                </div>
                            </div>
                        </TinderCard>
                    ))}
                </div>
            </div>

            <div className='buttons'>
                <button className='btn-action' onClick={() => swipe('left')}>
                    <X className="icon-x" size={30} />
                </button>
                <button className='btn-action' onClick={() => handleRightSwipe()}>
                    <Download className="icon-heart" size={30} />
                </button>
            </div>
        </div>
    )
}

export default App
